import { rateLimit } from 'express-rate-limit';
import { sendApiError } from './apiErrors.js';
const errorHandler = (code, message) => (req, res) => sendApiError(req, res, 429, code, message);
export const reportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: errorHandler('RATE_LIMITED', 'Too many submissions. Please wait before trying again.'),
});
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: errorHandler('LOGIN_RATE_LIMITED', 'Too many sign-in attempts. Try again later.'),
});
