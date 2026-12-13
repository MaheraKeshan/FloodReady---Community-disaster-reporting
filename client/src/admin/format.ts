import type { IncidentStatus, ReliefStatus } from '../types';

export function categoryLabel(category: string) {
  return category.replaceAll('_', ' ');
}

/** Human-readable freshness, e.g. "Expires in 5h" or "Expired 2d ago". */
export function expiryLabel(expiresAt: string | undefined, now = Date.now()): string | null {
  if (!expiresAt) return null;
  const diff = new Date(expiresAt).getTime() - now;
  if (Number.isNaN(diff)) return null;
  const abs = Math.abs(diff);
  const minutes = Math.max(1, Math.round(abs / 60000));
  const text =
    minutes < 60
      ? `${minutes}m`
      : minutes < 60 * 48
        ? `${Math.round(minutes / 60)}h`
        : `${Math.round(minutes / 1440)}d`;
  return diff > 0 ? `Expires in ${text}` : `Expired ${text} ago`;
}

export const statusTone: Record<IncidentStatus | ReliefStatus, string> = {
  pending_review: 'bg-warning/15 text-warning-foreground border-warning/40',
  verified: 'bg-success/15 text-success border-success/30',
  resolved: 'bg-primary/10 text-primary border-primary/25',
  expired: 'bg-muted text-muted-foreground border-border',
  rejected: 'bg-destructive/10 text-destructive border-destructive/30',
  open: 'bg-primary/10 text-primary border-primary/25',
  coordinating: 'bg-warning/15 text-warning-foreground border-warning/40',
  fulfilled: 'bg-success/15 text-success border-success/30',
};

export const statusText: Record<IncidentStatus | ReliefStatus, string> = {
  pending_review: 'Awaiting review',
  verified: 'Verified by moderator',
  resolved: 'Resolved',
  expired: 'Outdated',
  rejected: 'Rejected',
  open: 'Open',
  coordinating: 'Coordinating',
  fulfilled: 'Fulfilled',
};
