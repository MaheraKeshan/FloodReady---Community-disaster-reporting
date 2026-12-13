import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXPIRY_ACTOR,
  computeExpiresAt,
  dueClause,
  effectiveStatus,
  expireDueIncidents,
} from './expiry.js';

const HOUR = 60 * 60 * 1000;
const now = new Date('2026-12-13T10:00:00Z');

test('computeExpiresAt adds the TTL to the start time', () => {
  assert.equal(computeExpiresAt(now, 2 * HOUR).toISOString(), '2026-12-13T12:00:00.000Z');
});

test('effectiveStatus reports expired for overdue live reports only', () => {
  const past = new Date(now.getTime() - HOUR);
  const future = new Date(now.getTime() + HOUR);
  assert.equal(effectiveStatus({ status: 'verified', expiresAt: past }, now), 'expired');
  assert.equal(effectiveStatus({ status: 'pending_review', expiresAt: past }, now), 'expired');
  assert.equal(effectiveStatus({ status: 'verified', expiresAt: future }, now), 'verified');
  assert.equal(effectiveStatus({ status: 'resolved', expiresAt: past }, now), 'resolved');
  assert.equal(effectiveStatus({ status: 'rejected', expiresAt: past }, now), 'rejected');
  assert.equal(
    effectiveStatus({ status: 'verified', isDemo: true, expiresAt: past }, now),
    'verified',
  );
});

test('effectiveStatus falls back to createdAt + TTL when expiresAt is missing', () => {
  const old = new Date(now.getTime() - 3 * HOUR);
  const recent = new Date(now.getTime() - HOUR);
  assert.equal(effectiveStatus({ status: 'verified', createdAt: old }, now, 2 * HOUR), 'expired');
  assert.equal(
    effectiveStatus({ status: 'verified', createdAt: recent }, now, 2 * HOUR),
    'verified',
  );
});

test('dueClause excludes demo data and covers records without expiresAt', () => {
  const clause = dueClause(now, 2 * HOUR);
  assert.deepEqual(clause.isDemo, { $ne: true });
  assert.deepEqual(clause.$or[0], { expiresAt: { $lte: now } });
  assert.equal(clause.$or[1].expiresAt.$exists, false);
  assert.equal(clause.$or[1].createdAt.$lte.toISOString(), '2026-12-13T08:00:00.000Z');
});

test('expireDueIncidents expires pending and verified reports with an audit entry', async () => {
  const calls = [];
  const model = {
    async updateMany(filter, update) {
      calls.push({ filter, update });
      return { modifiedCount: calls.length };
    },
  };
  const total = await expireDueIncidents({ model, now, ttlMs: 2 * HOUR });
  assert.equal(total, 3);
  assert.deepEqual(
    calls.map((c) => c.filter.status),
    ['pending_review', 'verified'],
  );
  for (const { update } of calls) {
    assert.equal(update.$set.status, 'expired');
    const entry = update.$push.moderationHistory;
    assert.equal(entry.actor, EXPIRY_ACTOR);
    assert.equal(entry.newStatus, 'expired');
    assert.equal(entry.at, now);
  }
  assert.equal(calls[1].update.$push.moderationHistory.previousStatus, 'verified');
});
