import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import jwt from 'jsonwebtoken';

process.env.NODE_ENV = 'test';
process.env.ADMIN_SESSION_SECRET = 'test-session-secret-at-least-32-characters';
const { app } = await import('./index.js');
let server;
let baseUrl;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.close();
  await once(server, 'close');
});

async function assertApiError(response, expectedStatus, expectedCode) {
  assert.equal(response.status, expectedStatus);
  const body = await response.json();
  assert.equal(body.error, expectedCode);
  assert.equal(body.code, expectedCode);
  assert.equal(typeof body.message, 'string');
  assert.ok(body.message.length > 0);
  assert.equal(typeof body.requestId, 'string');
  assert.equal(response.headers.get('x-request-id'), body.requestId);
  return body;
}

test('health remains available while readiness reports a disconnected database', async () => {
  const health = await fetch(`${baseUrl}/api/health`);
  assert.equal(health.status, 200);
  assert.equal((await health.json()).status, 'ok');

  const ready = await fetch(`${baseUrl}/api/ready`);
  await assertApiError(ready, 503, 'DATABASE_UNAVAILABLE');
});

test('unknown routes return a standardized not-found response', async () => {
  const response = await fetch(`${baseUrl}/api/does-not-exist`);
  await assertApiError(response, 404, 'NOT_FOUND');
});

test('malformed JSON returns a readable standardized error', async () => {
  const response = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
    body: '{',
  });
  await assertApiError(response, 400, 'INVALID_JSON');
});

test('oversized JSON bodies return a standardized payload error', async () => {
  const response = await fetch(`${baseUrl}/api/incidents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: 'x'.repeat(21 * 1024) }),
  });
  await assertApiError(response, 413, 'PAYLOAD_TOO_LARGE');
});

test('disallowed origins return a standardized origin error', async () => {
  const response = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: 'https://untrusted.example' },
  });
  await assertApiError(response, 403, 'ORIGIN_NOT_ALLOWED');
});

test('incident validation errors include field-level details', async () => {
  const response = await fetch(`${baseUrl}/api/incidents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  const body = await assertApiError(response, 400, 'VALIDATION_ERROR');
  assert.ok(Array.isArray(body.details));
  assert.ok(body.details.some((detail) => detail.path === 'title'));
});

test('database-backed routes return an unavailable response while disconnected', async () => {
  const response = await fetch(`${baseUrl}/api/incidents`);
  await assertApiError(response, 503, 'DATABASE_UNAVAILABLE');
});

test('admin endpoints reject unauthenticated requests with a standardized error', async () => {
  const response = await fetch(`${baseUrl}/api/admin/stats`);
  await assertApiError(response, 401, 'AUTH_REQUIRED');
});

test('admin login fails closed while MongoDB is disconnected', async () => {
  const response = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'http://localhost:5173',
    },
    body: JSON.stringify({ email: 'admin@example.com', password: 'correct-password' }),
  });
  await assertApiError(response, 503, 'DATABASE_UNAVAILABLE');
});

test('existing admin sessions cannot open the dashboard while MongoDB is disconnected', async () => {
  const token = jwt.sign(
    { sub: 'admin@example.com', role: 'admin' },
    process.env.ADMIN_SESSION_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: '8h',
      issuer: 'floodready-api',
      audience: 'floodready-admin',
    },
  );
  const response = await fetch(`${baseUrl}/api/admin/me`, {
    headers: { Cookie: `floodready_admin=${token}` },
  });
  await assertApiError(response, 503, 'DATABASE_UNAVAILABLE');
});
