import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import Incident from '../models/Incident.js';
import ReliefRequest from '../models/ReliefRequest.js';
import AdminUser from '../models/AdminUser.js';
import { requireAdmin, requireAllowedOrigin, cookieOptions } from '../middleware/adminAuth.js';
import { loginLimiter } from '../services/limits.js';
import { evidenceId, findEvidenceImage, streamEvidenceImage } from '../services/evidence.js';
import { computeExpiresAt } from '../services/expiry.js';
import { requireDatabase, sendApiError, validationDetails } from '../services/apiErrors.js';
const router = Router();
router.post('/login', loginLimiter, requireAllowedOrigin, requireDatabase, async (req, res) => {
  const parsed = z
    .object({ email: z.string().email().max(254), password: z.string().min(1).max(200) })
    .safeParse(req.body);
  if (!parsed.success)
    return sendApiError(
      req,
      res,
      400,
      'VALIDATION_ERROR',
      'Enter a valid email and password.',
      validationDetails(parsed.error.issues),
    );
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32)
    return sendApiError(
      req,
      res,
      503,
      'ADMIN_NOT_CONFIGURED',
      'Administrator sign-in is not configured safely on the server.',
    );
  const admin = await AdminUser.findOne({
    email: parsed.data.email.toLowerCase(),
    isActive: true,
  })
    .select('+passwordHash')
    .lean();
  const validPassword = admin
    ? await bcrypt.compare(parsed.data.password, admin.passwordHash)
    : false;
  if (!admin || !validPassword)
    return sendApiError(req, res, 401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  const token = jwt.sign({ sub: admin.email, role: admin.role }, secret, {
    algorithm: 'HS256',
    expiresIn: '8h',
    issuer: 'floodready-api',
    audience: 'floodready-admin',
  });
  res.cookie(process.env.COOKIE_NAME || 'floodready_admin', token, {
    ...cookieOptions(),
    maxAge: 8 * 60 * 60 * 1000,
  });
  res.json({ user: { email: admin.email, role: admin.role } });
});
router.post('/logout', requireAllowedOrigin, (req, res) => {
  res.clearCookie(process.env.COOKIE_NAME || 'floodready_admin', cookieOptions());
  res.status(204).end();
});
router.use(requireAdmin);
router.use(requireDatabase);
router.get('/me', (req, res) => res.json({ user: { email: req.admin.sub, role: req.admin.role } }));
router.get('/stats', async (req, res, next) => {
  try {
    const [pendingIncidents, verifiedIncidents, expiredIncidents, openRelief] = await Promise.all([
      Incident.countDocuments({ status: 'pending_review' }),
      Incident.countDocuments({ status: 'verified' }),
      Incident.countDocuments({ status: 'expired' }),
      ReliefRequest.countDocuments({ status: { $in: ['open', 'coordinating'] } }),
    ]);
    res.json({ pendingIncidents, verifiedIncidents, expiredIncidents, openRelief });
  } catch (e) {
    next(e);
  }
});
router.get('/incidents', async (req, res, next) => {
  try {
    const items = await Incident.find({ status: { $ne: 'rejected' } })
      .sort({ createdAt: -1 })
      .limit(300)
      .lean();
    res.json({ items: items.map(publicIncident) });
  } catch (e) {
    next(e);
  }
});
router.get('/incidents/:id/evidence', async (req, res, next) => {
  try {
    if (!evidenceId(req.params.id))
      return sendApiError(req, res, 404, 'NOT_FOUND', 'The requested resource was not found.');
    const item = await Incident.findById(req.params.id).select('evidence').lean();
    if (!item)
      return sendApiError(req, res, 404, 'NOT_FOUND', 'The requested resource was not found.');
    res.set('Cache-Control', 'private, no-store');
    res.json({
      items: (item.evidence || []).map((photo) => ({
        id: photo.fileId.toString(),
        uploadedAt: photo.uploadedAt,
      })),
    });
  } catch (e) {
    next(e);
  }
});
router.get('/incidents/:id/evidence/:fileId', async (req, res, next) => {
  try {
    if (!evidenceId(req.params.id) || !evidenceId(req.params.fileId))
      return sendApiError(req, res, 404, 'NOT_FOUND', 'The requested resource was not found.');
    const item = await Incident.findById(req.params.id).select('evidence').lean();
    if (
      !item ||
      (item.evidence || []).every(
        (photo) => photo.fileId.toString() !== req.params.fileId.toLowerCase(),
      )
    )
      return sendApiError(req, res, 404, 'NOT_FOUND', 'The requested resource was not found.');
    const file = await findEvidenceImage(req.params.fileId, req.params.id);
    if (!file)
      return sendApiError(req, res, 404, 'NOT_FOUND', 'The requested resource was not found.');
    res.set({
      'Content-Type': 'image/jpeg',
      'Content-Disposition': 'inline; filename="incident-evidence.jpg"',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    });
    streamEvidenceImage(req.params.fileId).on('error', next).pipe(res);
  } catch (e) {
    next(e);
  }
});
const statusSchema = z
  .object({
    status: z.enum(['verified', 'resolved', 'expired', 'rejected', 'pending_review']),
    note: z.string().max(300).optional(),
  })
  .strict();
router.patch('/incidents/:id/status', requireAllowedOrigin, async (req, res, next) => {
  try {
    const parsed = statusSchema.safeParse(req.body);
    if (!parsed.success)
      return sendApiError(
        req,
        res,
        400,
        'VALIDATION_ERROR',
        'Unsupported status or note.',
        validationDetails(parsed.error.issues),
      );
    const item = await Incident.findById(req.params.id);
    if (!item)
      return sendApiError(req, res, 404, 'NOT_FOUND', 'The requested resource was not found.');
    const previousStatus = item.status;
    item.status = parsed.data.status;
    if (parsed.data.status === 'verified') item.lastVerifiedAt = new Date();
    // A moderator (re)confirming a report restarts its freshness window.
    if (['verified', 'pending_review'].includes(parsed.data.status))
      item.expiresAt = computeExpiresAt();
    item.moderationHistory.push({
      actor: req.admin.sub,
      previousStatus,
      newStatus: parsed.data.status,
      note: parsed.data.note || '',
      at: new Date(),
    });
    await item.save();
    res.json({ item: publicIncident(item) });
  } catch (e) {
    next(e);
  }
});
router.delete('/incidents/:id', requireAllowedOrigin, async (req, res, next) => {
  try {
    const item = await Incident.findById(req.params.id);
    if (!item)
      return sendApiError(req, res, 404, 'NOT_FOUND', 'The requested resource was not found.');
    const previousStatus = item.status;
    item.status = 'rejected';
    item.moderationHistory.push({
      actor: req.admin.sub,
      previousStatus,
      newStatus: 'rejected',
      note: 'Rejected by moderator',
      at: new Date(),
    });
    await item.save();
    res.status(204).end();
  } catch (e) {
    next(e);
  }
});
router.get('/relief', async (req, res, next) => {
  try {
    const items = await ReliefRequest.find({ status: { $ne: 'rejected' } })
      .sort({ createdAt: -1 })
      .limit(300)
      .lean();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});
router.patch('/relief/:id/status', requireAllowedOrigin, async (req, res, next) => {
  try {
    const p = z
      .object({
        status: z.enum(['open', 'coordinating', 'fulfilled', 'rejected', 'pending_review']),
      })
      .strict()
      .safeParse(req.body);
    if (!p.success)
      return sendApiError(
        req,
        res,
        400,
        'VALIDATION_ERROR',
        'Unsupported request status.',
        validationDetails(p.error.issues),
      );
    const item = await ReliefRequest.findById(req.params.id);
    if (!item)
      return sendApiError(req, res, 404, 'NOT_FOUND', 'The requested resource was not found.');
    const prev = item.status;
    item.status = p.data.status;
    item.moderationHistory.push({
      actor: req.admin.sub,
      previousStatus: prev,
      newStatus: p.data.status,
      at: new Date(),
    });
    await item.save();
    res.json({ item });
  } catch (e) {
    next(e);
  }
});
function publicIncident(i) {
  return {
    _id: i._id.toString(),
    title: i.title,
    description: i.description,
    category: i.category,
    status: i.status,
    district: i.district,
    locationLabel: i.locationLabel,
    coordinates: { latitude: i.location.coordinates[1], longitude: i.location.coordinates[0] },
    createdAt: i.createdAt,
    updatedAt: i.updatedAt,
    lastVerifiedAt: i.lastVerifiedAt,
    expiresAt: i.expiresAt,
    isDemo: i.isDemo,
    evidenceCount: i.evidence?.length || 0,
  };
}
export default router;
