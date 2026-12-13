import type { IncidentStatus, ReliefStatus } from '../types';
import { useLanguage, type MessageKey } from '../i18n';
const statusMessage: Record<IncidentStatus | ReliefStatus, MessageKey> = {
  pending_review: 'status.pending_review',
  verified: 'status.verified',
  resolved: 'status.resolved',
  expired: 'status.expired',
  rejected: 'status.rejected',
  open: 'status.open',
  coordinating: 'status.coordinating',
  fulfilled: 'status.fulfilled',
};
export default function StatusBadge({ status }: { status: IncidentStatus | ReliefStatus }) {
  const { t } = useLanguage();
  return <span className={`status-badge status-${status}`}>{t(statusMessage[status])}</span>;
}
