import { GridFSBucket, ObjectId } from 'mongodb';
import multer from 'multer';
import sharp from 'sharp';
import { Readable } from 'node:stream';
import mongoose from 'mongoose';
import { sendApiError } from './apiErrors.js';

export const MAX_EVIDENCE_FILES = 3;
export const MAX_EVIDENCE_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_CONCURRENT_INCIDENT_SUBMISSIONS = 2;
const MAX_IMAGE_PIXELS = 20_000_000;
const ACCEPTED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
let bucket;
let bucketDatabase;
let activeIncidentSubmissions = 0;

export class EvidenceUploadError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = 'EvidenceUploadError';
    this.status = status;
  }
}

export const evidenceUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_EVIDENCE_FILE_BYTES,
    files: MAX_EVIDENCE_FILES,
    fields: 10,
    fieldSize: 10 * 1024,
    parts: 10 + MAX_EVIDENCE_FILES,
  },
  fileFilter(_req, file, callback) {
    if (!ACCEPTED_MIME_TYPES.has(file.mimetype)) {
      callback(new EvidenceUploadError('Upload JPEG, PNG, or WebP images only.'));
      return;
    }
    callback(null, true);
  },
});

export function limitConcurrentIncidentSubmissions(_req, res, next) {
  if (activeIncidentSubmissions >= MAX_CONCURRENT_INCIDENT_SUBMISSIONS) {
    res.set('Retry-After', '30');
    sendApiError(
      _req,
      res,
      503,
      'UPLOAD_BUSY',
      'Incident submissions are busy. Please wait and try again.',
    );
    return;
  }

  activeIncidentSubmissions += 1;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    activeIncidentSubmissions -= 1;
  };
  res.once('finish', release);
  res.once('close', release);
  next();
}

export async function normalizeEvidenceImage(buffer, claimedMimeType) {
  let metadata;
  try {
    metadata = await sharp(buffer, {
      failOn: 'error',
      limitInputPixels: MAX_IMAGE_PIXELS,
    }).metadata();
  } catch {
    throw new EvidenceUploadError('One of the selected files is not a valid image.');
  }

  if (!['jpeg', 'png', 'webp'].includes(metadata.format) || !metadata.width || !metadata.height) {
    throw new EvidenceUploadError('Upload JPEG, PNG, or WebP images only.');
  }
  const detectedMimeType = metadata.format === 'jpeg' ? 'image/jpeg' : `image/${metadata.format}`;
  if (claimedMimeType && claimedMimeType !== detectedMimeType) {
    throw new EvidenceUploadError('The image contents do not match the selected file type.');
  }

  let normalized;
  try {
    normalized = await sharp(buffer, { failOn: 'error', limitInputPixels: MAX_IMAGE_PIXELS })
      .rotate()
      .resize({ width: 2048, height: 2048, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 82 })
      .toBuffer();
  } catch {
    throw new EvidenceUploadError('The selected image could not be processed.');
  }

  if (normalized.byteLength > MAX_EVIDENCE_FILE_BYTES) {
    throw new EvidenceUploadError('The processed image is too large. Choose a smaller photo.', 413);
  }
  return normalized;
}

function getBucket() {
  if (!mongoose.connection.db)
    throw new Error('Evidence storage is unavailable because MongoDB is not connected.');
  if (!bucket || bucketDatabase !== mongoose.connection.db) {
    bucketDatabase = mongoose.connection.db;
    bucket = new GridFSBucket(bucketDatabase, { bucketName: 'incidentEvidence' });
  }
  return bucket;
}

export async function storeEvidenceImage(incidentId, buffer) {
  const fileId = new ObjectId();
  const upload = getBucket().openUploadStreamWithId(fileId, `evidence-${fileId}.jpg`, {
    contentType: 'image/jpeg',
    metadata: { incidentId: new ObjectId(incidentId) },
  });
  try {
    await new Promise((resolve, reject) => {
      upload.once('finish', resolve);
      upload.once('error', reject);
      Readable.from(buffer).pipe(upload);
    });
  } catch (error) {
    try {
      const db = mongoose.connection.db;
      await Promise.all([
        db.collection('incidentEvidence.files').deleteOne({ _id: fileId }),
        db.collection('incidentEvidence.chunks').deleteMany({ files_id: fileId }),
      ]);
    } catch (cleanupError) {
      console.error(
        JSON.stringify({
          level: 'error',
          message: 'Failed to remove incomplete evidence upload.',
          fileId: fileId.toString(),
          cleanupMessage: cleanupError.message,
        }),
      );
    }
    throw error;
  }
  return fileId;
}

export async function deleteEvidenceImage(fileId) {
  await getBucket().delete(new ObjectId(fileId));
}

export function findEvidenceImage(fileId, incidentId) {
  return getBucket()
    .find({
      _id: new ObjectId(fileId),
      'metadata.incidentId': new ObjectId(incidentId),
    })
    .next();
}

export function streamEvidenceImage(fileId) {
  return getBucket().openDownloadStream(new ObjectId(fileId));
}

export function evidenceId(value) {
  return ObjectId.isValid(value) && String(new ObjectId(value)) === value.toLowerCase();
}

export function handleEvidenceUploadError(error, req, res, next) {
  if (error instanceof EvidenceUploadError) {
    sendApiError(
      req,
      res,
      error.status,
      error.status === 413 ? 'EVIDENCE_TOO_LARGE' : 'INVALID_EVIDENCE',
      error.message,
    );
    return;
  }
  if (error instanceof multer.MulterError) {
    const tooLarge = error.code === 'LIMIT_FILE_SIZE';
    sendApiError(
      req,
      res,
      tooLarge ? 413 : 400,
      tooLarge ? 'EVIDENCE_TOO_LARGE' : 'INVALID_EVIDENCE_UPLOAD',
      tooLarge
        ? 'Each photo must be 5 MB or smaller.'
        : `Upload no more than ${MAX_EVIDENCE_FILES} photos, with a combined form size within the upload limits.`,
    );
    return;
  }
  next(error);
}
