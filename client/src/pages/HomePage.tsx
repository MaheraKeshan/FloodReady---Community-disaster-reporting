import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Filter,
  LocateFixed,
  Search,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { getIncidents } from '../api';
import { demoIncidents } from '../demo';
import type { Incident } from '../types';
import MapPanel from '../components/MapPanel';
import IncidentCard from '../components/IncidentCard';
import StatusBadge from '../components/StatusBadge';
import { useLanguage, type MessageKey } from '../i18n';
const categoryLabelKeys: Record<string, MessageKey> = {
  road_flooding: 'category.road_flooding',
  rising_water: 'category.rising_water',
  landslide: 'category.landslide',
  road_obstruction: 'category.road_obstruction',
  infrastructure_damage: 'category.infrastructure_damage',
  other: 'category.other',
};
export default function HomePage() {
  const { t } = useLanguage();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [selected, setSelected] = useState<string>();
  useEffect(() => {
    getIncidents()
      .then(setIncidents)
      .catch(() => {
        if (import.meta.env.VITE_DEMO_MODE === 'true') setIncidents(demoIncidents);
        else setHasLoadError(true);
      })
      .finally(() => setLoading(false));
  }, []);
  const filtered = useMemo(
    () =>
      incidents.filter(
        (i) =>
          `${i.title} ${i.district} ${i.locationLabel} ${t(categoryLabelKeys[i.category])}`
            .toLowerCase()
            .includes(search.toLowerCase()) &&
          (status === 'all' || i.status === status),
      ),
    [incidents, search, status, t],
  );
  const mapCenter: [number, number] = selected
    ? (() => {
        const i = incidents.find((x) => x._id === selected);
        return i
          ? [i.coordinates.latitude, i.coordinates.longitude]
          : ([7.45, 80.15] as [number, number]);
      })()
    : [7.45, 80.15];
  return (
    <main className="wrap page-main home-page">
      <section className="hero-row">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-dot" /> {t('home.eyebrow')}
          </span>
          <h1>
            {t('home.title')}
            <br />
            <em>{t('home.titleEm')}</em>
          </h1>
          <p className="hero-copy">{t('home.copy')}</p>
          <div className="hero-actions">
            <Link className="button button-primary" to="/report">
              {t('nav.report')} <ArrowUpRight size={16} />
            </Link>
            <a
              className="button button-secondary"
              href="https://www.dmc.gov.lk/"
              target="_blank"
              rel="noreferrer"
            >
              {t('home.official')} <ArrowUpRight size={15} />
            </a>
          </div>
        </div>
        <div className="hero-aside">
          <div className="hero-aside-icon">
            <ShieldCheck size={21} />
          </div>
          <div>
            <strong>{t('home.contextTitle')}</strong>
            <p>{t('home.contextCopy')}</p>
          </div>
        </div>
      </section>
      <section className="map-explorer">
        <div className="map-column">
          <div className="section-kicker">
            <span>{t('home.map')}</span>
            <span>
              <LocateFixed size={13} /> {t('home.country')}
            </span>
          </div>
          <MapPanel
            incidents={filtered}
            selectedId={selected}
            onSelect={setSelected}
            center={mapCenter}
          />
          <div className="map-legend">
            <span>
              <i className="legend-dot dot-pending" />
              {t('home.awaiting')}
            </span>
            <span>
              <i className="legend-dot dot-verified" />
              {t('home.verified')}
            </span>
            <span>
              <i className="legend-dot dot-expired" />
              {t('home.outdated')}
            </span>
          </div>
        </div>
        <aside className="reports-column">
          <div className="reports-heading">
            <div>
              <span className="eyebrow-small">{t('home.recent')}</span>
              <h2>
                {t('home.reports')} <span>{filtered.length.toString().padStart(2, '0')}</span>
              </h2>
            </div>
            <button className="icon-button" title={t('home.all')}>
              <Filter size={17} />
            </button>
          </div>
          <label className="search-box">
            <Search size={17} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('home.search')}
              aria-label={t('home.search')}
            />
          </label>
          <div className="filter-row">
            <button
              className={status === 'all' ? 'filter-chip active' : 'filter-chip'}
              onClick={() => setStatus('all')}
            >
              {t('home.all')}
            </button>
            <button
              className={status === 'verified' ? 'filter-chip active' : 'filter-chip'}
              onClick={() => setStatus('verified')}
            >
              {t('status.verified')}
            </button>
            <button
              className={status === 'pending_review' ? 'filter-chip active' : 'filter-chip'}
              onClick={() => setStatus('pending_review')}
            >
              {t('home.awaiting')}
            </button>
          </div>
          <div className="incident-list">
            {loading ? (
              <div className="empty-state">{t('home.loading')}</div>
            ) : hasLoadError ? (
              <div className="empty-state error-state">
                <TriangleAlert size={20} />
                {t('home.loadError')}
              </div>
            ) : filtered.length ? (
              filtered.map((i) => (
                <IncidentCard key={i._id} incident={i} onClick={() => setSelected(i._id)} />
              ))
            ) : (
              <div className="empty-state">{t('home.noMatches')}</div>
            )}
          </div>
          <Link className="text-link" to="/report">
            {t('home.newObservation')} <ArrowDownRight size={15} />
          </Link>
        </aside>
      </section>
      <section className="trust-strip">
        <div>
          <span className="trust-icon">
            <ShieldCheck size={18} />
          </span>
          <div>
            <strong>{t('home.visibleTitle')}</strong>
            <span>{t('home.visibleCopy')}</span>
          </div>
        </div>
        <div>
          <span className="trust-icon trust-icon-warm">
            <Clock3Icon />
          </span>
          <div>
            <strong>{t('home.freshTitle')}</strong>
            <span>{t('home.freshCopy')}</span>
          </div>
        </div>
        <div>
          <span className="trust-icon">
            <TriangleAlert size={18} />
          </span>
          <div>
            <strong>{t('home.officialTitle')}</strong>
            <span>{t('home.officialCopy')}</span>
          </div>
        </div>
      </section>
    </main>
  );
}
function Clock3Icon() {
  return <span className="clock-glyph">◷</span>;
}
