import type { IncidentStatus, ReliefStatus } from '../types';
import { Badge } from './ui/badge';
import { statusText, statusTone } from './format';
import { cn } from './lib/utils';

export default function StatusPill({ status }: { status: IncidentStatus | ReliefStatus }) {
  return (
    <Badge variant="outline" className={cn('h-6 px-2.5', statusTone[status])}>
      {statusText[status]}
    </Badge>
  );
}
