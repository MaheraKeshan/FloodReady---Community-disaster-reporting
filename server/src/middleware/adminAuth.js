import jwt from 'jsonwebtoken';
import { sendApiError } from '../services/apiErrors.js';
export function requireAdmin(req, res, next) {
  const token = req.cookies?.[process.env.COOKIE_NAME || 'floodready_admin'];
  if (!token)
    return sendApiError(req, res, 401, 'AUTH_REQUIRED', 'Administrator sign-in is required.');
  try {
    req.admin = jwt.verify(token, process.env.ADMIN_SESSION_SECRET, {
      algorithms: ['HS256'],
      issuer: 'floodready-api',
      audience: 'floodready-admin',
    });
    next();
  } catch {
    res.clearCookie(process.env.COOKIE_NAME || 'floodready_admin', cookieOptions());
    return sendApiError(
      req,
      res,
      401,
      'SESSION_INVALID',
      'Your session expired. Please sign in again.',
    );
  }
}
export function requireAllowedOrigin(req, res, next) {
  const origin = req.get('origin');
  const allowed = (process.env.CLIENT_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
  if (!origin || !allowed.includes(origin))
    return sendApiError(req, res, 403, 'ORIGIN_NOT_ALLOWED', 'This browser origin is not allowed.');
  next();
}
export function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/admin',
  };
}
