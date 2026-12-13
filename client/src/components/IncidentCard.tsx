import { ArrowUpRight, Clock3, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Incident } from '../types';
import StatusBadge from './StatusBadge';
import { useLanguage } from '../i18n';
export default function IncidentCard({
  incident,
  onClick,
}: {
  incident: Incident;
  onClick?: () => void;
}) {
  const { t } = useLanguage();
  return (
    <article className="incident-card" onClick={onClick}>
      <span className={`incident-symbol symbol-${incident.status}`}>
        <MapPin size={18} />
      </span>
      <div className="incident-main">
        <Link to={`/reports/${incident._id}`} className="incident-title">
          {incident.title}
          <ArrowUpRight size={14} />
        </Link>
        <p className="incident-meta">
          <MapPin size={12} />
          {incident.district} · {incident.locationLabel}
        </p>
        <p className="incident-meta">
          <Clock3 size={12} />
          {incident.isDemo
            ? t('incident.sampleData')
            : new Date(incident.createdAt).toLocaleString()}
        </p>
        <StatusBadge status={incident.status} />
      </div>
    </article>
  );
}
