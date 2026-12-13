import { Router } from 'express';
import { z } from 'zod';
import ReliefRequest from '../models/ReliefRequest.js';
import { reportLimiter } from '../services/limits.js';
import {
  isDatabaseReady,
  requireDatabase,
  sendApiError,
  validationDetails,
} from '../services/apiErrors.js';
const router = Router();
const schema = z
  .object({
    title: z.string().trim().min(4).max(100),
    description: z.string().trim().min(10).max(700),
    needType: z.enum([
      'Water',
      'Food',
      'Shelter',
      'Transport',
      'Medical supplies',
      'Hygiene supplies',
      'Other',
    ]),
    district: z.string().trim().min(2).max(80),
    locationLabel: z.string().trim().min(2).max(140),
    quantity: z.string().trim().max(100).optional(),
    priority: z.enum(['normal', 'soon', 'urgent']).default('soon'),
  })
  .strict();
router.get('/', requireDatabase, async (req, res, next) => {
  try {
    const publicFilter = { status: { $in: ['open', 'coordinating'] } };
    if (process.env.NODE_ENV === 'production') publicFilter.isDemo = { $ne: true };
    const items = await ReliefRequest.find(publicFilter).sort({ createdAt: -1 }).limit(100).lean();
    res.json({ items, count: items.length });
  } catch (e) {
    next(e);
  }
});
router.post('/', reportLimiter, async (req, res, next) => {
  try {
    const p = schema.safeParse(req.body);
    if (!p.success)
      return sendApiError(
        req,
        res,
        400,
        'VALIDATION_ERROR',
        'Check the request fields.',
        validationDetails(p.error.issues),
      );
    if (!isDatabaseReady())
      return sendApiError(
        req,
        res,
        503,
        'DATABASE_UNAVAILABLE',
        'The service is temporarily unavailable. Please try again shortly.',
      );
    const item = await ReliefRequest.create({ ...p.data, status: 'pending_review' });
    res.status(201).json({ item, message: 'Assistance request submitted for review.' });
  } catch (e) {
    next(e);
  }
});
export default router;
