import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
import {
  EvidenceUploadError,
  MAX_CONCURRENT_INCIDENT_SUBMISSIONS,
  MAX_EVIDENCE_FILES,
  MAX_EVIDENCE_FILE_BYTES,
  evidenceId,
  limitConcurrentIncidentSubmissions,
  normalizeEvidenceImage,
} from './evidence.js';

const adminRoutes = await readFile(new URL('../routes/admin.js', import.meta.url), 'utf8');
const incidentRoutes = await readFile(new URL('../routes/incidents.js', import.meta.url), 'utf8');
const incidentModel = await readFile(new URL('../models/Incident.js', import.meta.url), 'utf8');

test('incident evidence accepts a bounded number of supported-size photos', () => {
  assert.equal(MAX_EVIDENCE_FILES, 3);
  assert.equal(MAX_EVIDENCE_FILE_BYTES, 5 * 1024 * 1024);
  assert.equal(MAX_CONCURRENT_INCIDENT_SUBMISSIONS, 2);
});

test('concurrent incident submissions are capped and slots release after responses', () => {
  const createResponse = () => {
    const response = new EventEmitter();
    response.statusCode = 200;
    response.set = function () {
      return this;
    };
    response.status = function (code) {
      this.statusCode = code;
      return this;
    };
    response.json = function (body) {
      this.body = body;
      return this;
    };
    return response;
  };
  const responses = Array.from({ length: 3 }, createResponse);
  let nextCount = 0;
  responses.forEach((response) =>
    limitConcurrentIncidentSubmissions({}, response, () => {
      nextCount += 1;
    }),
  );
  assert.equal(nextCount, 2);
  assert.equal(responses[2].statusCode, 503);
  responses[0].emit('finish');
  const fourthResponse = createResponse();
  limitConcurrentIncidentSubmissions({}, fourthResponse, () => {
    nextCount += 1;
  });
  assert.equal(nextCount, 3);
  responses[1].emit('close');
  fourthResponse.emit('finish');
});

test('uploaded images are decoded and normalized to metadata-free JPEG', async () => {
  const source = await sharp({
    create: { width: 40, height: 30, channels: 3, background: '#078f7a' },
  })
    .png()
    .toBuffer();
  const normalized = await normalizeEvidenceImage(source, 'image/png');
  const metadata = await sharp(normalized).metadata();

  assert.equal(metadata.format, 'jpeg');
  assert.equal(metadata.width, 40);
  assert.equal(metadata.height, 30);
  assert.equal(metadata.exif, undefined);
});

test('invalid and unsupported image bytes are rejected', async () => {
  await assert.rejects(
    normalizeEvidenceImage(Buffer.from('not an image'), 'image/png'),
    EvidenceUploadError,
  );
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"></svg>');
  await assert.rejects(normalizeEvidenceImage(svg, 'image/svg+xml'), EvidenceUploadError);
  const png = await sharp({ create: { width: 2, height: 2, channels: 3, background: '#000000' } })
    .png()
    .toBuffer();
  await assert.rejects(normalizeEvidenceImage(png, 'image/jpeg'), EvidenceUploadError);
});

test('private evidence endpoints are behind administrator authentication and absent from public responses', () => {
  const compactAdminRoutes = adminRoutes.replace(/\s+/g, '');
  assert.ok(
    compactAdminRoutes.indexOf('router.use(requireAdmin);') <
      compactAdminRoutes.indexOf("router.get('/incidents/:id/evidence'"),
  );
  assert.match(compactAdminRoutes, /'Cache-Control','private,no-store'/);
  assert.match(incidentModel, /evidence:\s*\[/);
  assert.doesNotMatch(incidentRoutes, /evidenceUrls|evidenceCount/);
});

test('evidence identifiers must be MongoDB ObjectIds', () => {
  assert.equal(evidenceId('64b000000000000000000001'), true);
  assert.equal(evidenceId('not-an-id'), false);
});
