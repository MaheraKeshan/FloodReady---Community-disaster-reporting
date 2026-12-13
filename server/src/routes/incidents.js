import { Router } from 'express';
import { z } from 'zod';
import Incident from '../models/Incident.js';
import {
  isDatabaseReady,
  requireDatabase,
  sendApiError,
  validationDetails,
} from '../services/apiErrors.js';
import { reportLimiter } from '../services/limits.js';
import { computeExpiresAt, dueClause, effectiveStatus } from '../services/expiry.js';
import {
  deleteEvidenceImage,
  evidenceUpload,
  handleEvidenceUploadError,
  limitConcurrentIncidentSubmissions,
  normalizeEvidenceImage,
  storeEvidenceImage,
  MAX_EVIDENCE_FILES,
} from '../services/evidence.js';
const router = Router();
const createSchema = z
  .object({
    title: z.string().trim().min(5).max(100),
    description: z.string().trim().min(15).max(1000),
    category: z.enum([
      'road_flooding',
      'rising_water',
      'landslide',
      'road_obstruction',
      'infrastructure_damage',
      'other',
    ]),
    district: z.string().trim().min(2).max(80),
    locationLabel: z.string().trim().min(2).max(140),
    latitude: z.coerce.number().min(5.8).max(10.1),
    longitude: z.coerce.number().min(79.4).max(82.1),
  })
  .strict();
function publicItem(i, now = new Date()) {
  return {
    _id: i._id.toString(),
    title: i.title,
    description: i.description,
    category: i.category,
    status: effectiveStatus(i, now),
    district: i.district,
    locationLabel: i.locationLabel,
    coordinates: { latitude: i.location.coordinates[1], longitude: i.location.coordinates[0] },
    createdAt: i.createdAt,
    updatedAt: i.updatedAt,
    lastVerifiedAt: i.lastVerifiedAt,
    expiresAt: i.expiresAt,
    isDemo: i.isDemo,
  };
}
function parseEvidence(req, res, next) {
  evidenceUpload.array('evidence', MAX_EVIDENCE_FILES)(req, res, (error) => {
    if (error) return handleEvidenceUploadError(error, req, res, next);
    next();
  });
}
router.get('/', requireDatabase, async (req, res, next) => {
  try {
    const filter = { status: { $ne: 'rejected' } };
    if (process.env.NODE_ENV === 'production') filter.isDemo = { $ne: true };
    const requested = String(req.query.status || '');
    if (['pending_review', 'verified', 'resolved'].includes(requested)) {
      filter.status = requested;
      // Hide reports whose freshness window has passed but the sweep has not yet marked.
      if (requested !== 'resolved') filter.$nor = [dueClause()];
    } else if (requested === 'expired') {
      delete filter.status;
      filter.$or = [{ status: 'expired' }, dueClause()];
    }
    if (req.query.district)
      filter.district = {
        $regex: escapeRegex(String(req.query.district).slice(0, 80)),
        $options: 'i',
      };
    const items = await Incident.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    res.json({ items: items.map((item) => publicItem(item)), count: items.length });
  } catch (e) {
    next(e);
  }
});
router.post(
  '/',
  reportLimiter,
  limitConcurrentIncidentSubmissions,
  parseEvidence,
  async (req, res, next) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success)
      return sendApiError(
        req,
        res,
        400,
        'VALIDATION_ERROR',
        'Check the required fields and coordinate ranges.',
        validationDetails(parsed.error.issues),
      );
    if (!isDatabaseReady())
      return sendApiError(
        req,
        res,
        503,
        'DATABASE_UNAVAILABLE',
        'The service is temporarily unavailable. Please try again shortly.',
      );
    let item;
    const storedFileIds = [];
    try {
      const v = parsed.data;
      const normalizedPhotos = await Promise.all(
        (req.files || []).map((file) => normalizeEvidenceImage(file.buffer, file.mimetype)),
      );
      item = new Incident({
        title: v.title,
        description: v.description,
        category: v.category,
        district: v.district,
        locationLabel: v.locationLabel,
        location: { type: 'Point', coordinates: [v.longitude, v.latitude] },
        status: 'pending_review',
        expiresAt: computeExpiresAt(),
      });
      for (const photo of normalizedPhotos)
        storedFileIds.push(await storeEvidenceImage(item._id, photo));
      item.evidence = storedFileIds.map((fileId) => ({ fileId }));
      await item.save();
      res
        .status(201)
        .json({ item: publicItem(item), message: 'Report submitted for moderator review.' });
    } catch (error) {
      const cleanup = await Promise.allSettled(storedFileIds.map(deleteEvidenceImage));
      const cleanupErrors = cleanup.filter((result) => result.status === 'rejected');
      if (cleanupErrors.length) {
        console.error(
          JSON.stringify({
            level: 'error',
            message: 'Failed to clean up evidence after incident submission failed.',
            incidentId: item?._id.toString(),
            failedFiles: cleanupErrors.length,
          }),
        );
        return next(
          new Error('Incident submission failed and evidence cleanup was incomplete.', {
            cause: error,
          }),
        );
      }
      next(error);
    }
  },
);
router.get('/:id', requireDatabase, async (req, res, next) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id))
      return sendApiError(req, res, 404, 'NOT_FOUND', 'This report is not available.');
    const item = await Incident.findById(req.params.id).lean();
    if (
      !item ||
      item.status === 'rejected' ||
      (process.env.NODE_ENV === 'production' && item.isDemo)
    )
      return sendApiError(req, res, 404, 'NOT_FOUND', 'This report is not available.');
    res.json({ item: publicItem(item) });
  } catch (e) {
    next(e);
  }
});
function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
export default router;
