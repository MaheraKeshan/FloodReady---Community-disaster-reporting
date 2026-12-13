import mongoose from 'mongoose';
import Incident from '../models/Incident.js';

export const EXPIRY_ACTOR = 'system:expiry';
const LIVE_STATUSES = ['pending_review', 'verified'];

function readNumber(name, fallback, min, max) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  return Number.isFinite(value) && value >= min && value <= max ? value : fallback;
}

/** How long a report stays "current" after submission or (re)verification. */
export function incidentTtlMs() {
  return readNumber('INCIDENT_EXPIRY_HOURS', 48, 1, 24 * 30) * 60 * 60 * 1000;
}

export function sweepIntervalMs() {
  return readNumber('EXPIRY_SWEEP_MINUTES', 5, 1, 24 * 60) * 60 * 1000;
}

export function computeExpiresAt(from = new Date(), ttlMs = incidentTtlMs()) {
  return new Date(from.getTime() + ttlMs);
}

/**
 * Mongo clause matching live (pending/verified) reports whose freshness window has passed.
 * Falls back to createdAt + TTL for older records that have no expiresAt.
 * Demo records are fictional and never auto-expire.
 */
export function dueClause(now = new Date(), ttlMs = incidentTtlMs(), status) {
  return {
    status: status || { $in: LIVE_STATUSES },
    isDemo: { $ne: true },
    $or: [
      { expiresAt: { $lte: now } },
      { expiresAt: { $exists: false }, createdAt: { $lte: new Date(now.getTime() - ttlMs) } },
    ],
  };
}

/** Status to show publicly, so a stale report is never presented as current even between sweeps. */
export function effectiveStatus(item, now = new Date(), ttlMs = incidentTtlMs()) {
  if (!LIVE_STATUSES.includes(item.status) || item.isDemo) return item.status;
  const expiresAt = item.expiresAt
    ? new Date(item.expiresAt)
    : new Date(new Date(item.createdAt).getTime() + ttlMs);
  return expiresAt.getTime() <= now.getTime() ? 'expired' : item.status;
}

/** Marks overdue reports as expired and records an audit entry for each. Idempotent. */
export async function expireDueIncidents({
  model = Incident,
  now = new Date(),
  ttlMs = incidentTtlMs(),
} = {}) {
  let expired = 0;
  for (const previousStatus of LIVE_STATUSES) {
    const result = await model.updateMany(dueClause(now, ttlMs, previousStatus), {
      $set: { status: 'expired' },
      $push: {
        moderationHistory: {
          actor: EXPIRY_ACTOR,
          previousStatus,
          newStatus: 'expired',
          note: 'Automatically expired: freshness window elapsed.',
          at: now,
        },
      },
    });
    expired += result?.modifiedCount || 0;
  }
  return expired;
}

export function startExpiryScheduler() {
  let running = false;
  const run = async () => {
    if (running || mongoose.connection.readyState !== 1) return;
    running = true;
    try {
      const expired = await expireDueIncidents();
      if (expired)
        console.log(JSON.stringify({ level: 'info', message: 'Expired stale reports.', expired }));
    } catch (error) {
      console.error(
        JSON.stringify({
          level: 'error',
          message: 'Expiry sweep failed.',
          error: error?.message || 'unknown',
        }),
      );
    } finally {
      running = false;
    }
  };
  run();
  const timer = setInterval(run, sweepIntervalMs());
  timer.unref();
  return () => clearInterval(timer);
}
