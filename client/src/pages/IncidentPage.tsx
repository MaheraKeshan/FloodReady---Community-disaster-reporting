import { useEffect, useState } from 'react';
import { ArrowLeft, Clock3, ExternalLink, MapPin, ShieldCheck, TriangleAlert } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { getIncident } from '../api';
import { demoIncidents } from '../demo';
import type { Incident } from '../types';
import MapPanel from '../components/MapPanel';
import StatusBadge from '../components/StatusBadge';
import { useLanguage } from '../i18n';

export default function IncidentPage() {
  const { t } = useLanguage();
  const { id = '' } = useParams();
  const [item, setItem] = useState<Incident | null>(null);
  const [notFound, setNotFound] = useState(false);
  useEffect(() => {
    getIncident(id)
      .then(setItem)
      .catch(() => {
        const demo =
          import.meta.env.VITE_DEMO_MODE === 'true'
            ? demoIncidents.find((incident) => incident._id === id)
            : undefined;
        if (demo) setItem(demo);
        else setNotFound(true);
      });
  }, [id]);

  if (notFound)
    return (
      <main className="wrap page-main">
        <div className="empty-state error-state">
          {t('incident.notFound')}
          <Link to="/">{t('incident.returnMap')}</Link>
        </div>
      </main>
    );
  if (!item)
    return (
      <main className="wrap page-main">
        <div className="empty-state">{t('incident.loading')}</div>
      </main>
    );
  return (
    <main className="wrap page-main detail-page">
      <Link to="/" className="back-link">
        <ArrowLeft size={15} /> {t('incident.back')}
      </Link>
      <div className="page-heading detail-heading">
        <span className="eyebrow-small">
          {t('incident.details')} · {item.district.toUpperCase()}
        </span>
        <h1>{item.title}</h1>
        <p>
          <MapPin size={14} />
          {item.locationLabel} · {item.district}
        </p>
      </div>
      <div className="detail-grid">
        <section className="detail-main-card">
          <div className="detail-map-wrap">
            <MapPanel
              incidents={[item]}
              center={[item.coordinates.latitude, item.coordinates.longitude]}
            />
          </div>
          <div className="detail-main-body">
            <StatusBadge status={item.status} />
            <h2>{t('incident.what')}</h2>
            <p>{item.description}</p>
            <div className="detail-meta-row">
              <span>
                <Clock3 size={14} />
                {item.isDemo ? t('incident.sampleData') : new Date(item.createdAt).toLocaleString()}
              </span>
              <span>
                <ShieldCheck size={14} />
                {t('incident.source')}
              </span>
            </div>
          </div>
        </section>
        <aside className="detail-side">
          <div className="info-card">
            <span className="eyebrow-small">{t('incident.quality')}</span>
            <h3>{t('incident.freshness')}</h3>
            <p>{t('incident.qualityCopy')}</p>
            <div className="info-pair">
              <span>{t('incident.lastUpdated')}</span>
              <strong>
                {item.isDemo ? t('incident.sampleDate') : new Date(item.updatedAt).toLocaleString()}
              </strong>
            </div>
            <div className="info-pair">
              <span>{t('status.verified')}</span>
              <strong>
                {item.status === 'verified' ? t('incident.reviewed') : t('incident.unverified')}
              </strong>
            </div>
          </div>
          <div className="urgent-card">
            <TriangleAlert size={19} />
            <h3>{t('incident.urgent')}</h3>
            <p>{t('incident.urgentCopy')}</p>
            <a href="https://www.dmc.gov.lk/" target="_blank" rel="noreferrer">
              {t('incident.dmc')} <ExternalLink size={14} />
            </a>
          </div>
          <Link to="/report" className="button button-primary full-width">
            {t('incident.newer')}
          </Link>
        </aside>
      </div>
    </main>
  );
}
