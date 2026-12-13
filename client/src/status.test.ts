import { describe, expect, it } from 'vitest';
import { statusLabel } from './status';
describe('statusLabel', () => {
  it('uses safety-conscious human-readable labels', () => {
    expect(statusLabel('pending_review')).toBe('Awaiting review');
    expect(statusLabel('verified')).toBe('Verified by moderator');
    expect(statusLabel('expired')).toBe('Outdated');
  });
  it('formats unknown status values without throwing', () => {
    expect(statusLabel('future_status')).toBe('future status');
  });
});
