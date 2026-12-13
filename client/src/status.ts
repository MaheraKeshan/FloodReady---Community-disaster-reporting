const labels: Record<string, string> = {
  pending_review: 'Awaiting review',
  verified: 'Verified by moderator',
  resolved: 'Resolved',
  expired: 'Outdated',
  rejected: 'Rejected',
  open: 'Open',
  coordinating: 'Coordinating',
  fulfilled: 'Fulfilled',
};
export function statusLabel(status: string): string {
  return labels[status] || status.replaceAll('_', ' ');
}
