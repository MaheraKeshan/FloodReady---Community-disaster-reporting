import { useEffect, useState } from 'react';
import { ArrowUpRight, HandHeart, MapPin, PackageCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getReliefRequests } from '../api';
import { demoRelief } from '../demo';
import type { ReliefRequest } from '../types';
import StatusBadge from '../components/StatusBadge';
import { useLanguage, type MessageKey } from '../i18n';

const needLabelKeys: Record<string, MessageKey> = {
  Water: 'need.water',
  Food: 'need.food',
  Shelter: 'need.shelter',
  Transport: 'need.transport',
  'Medical supplies': 'need.medical',
  'Hygiene supplies': 'need.hygiene',
  Other: 'need.other',
};

export default function ReliefPage() {
  const { t } = useLanguage();
  const [items, setItems] = useState<ReliefRequest[]>([]);
  const [hasError, setHasError] = useState(false);
  useEffect(() => {
    getReliefRequests()
      .then(setItems)
      .catch(() => {
        if (import.meta.env.VITE_DEMO_MODE === 'true') setItems(demoRelief);
        else setHasError(true);
      });
  }, []);

  return (
    <main className="wrap page-main relief-page">
      <div className="page-heading">
        <span className="eyebrow-small">{t('relief.eyebrow')}</span>
        <h1>{t('relief.title')}</h1>
        <p>{t('relief.intro')}</p>
      </div>
      <div className="relief-intro">
        <span>
          <HandHeart size={22} />
        </span>
        <div>
          <strong>{t('relief.responsible')}</strong>
          <p>{t('relief.responsibleCopy')}</p>
        </div>
        <Link to="/relief/new" className="button button-primary">
          {t('relief.create')} <ArrowUpRight size={15} />
        </Link>
      </div>
      {hasError ? (
        <div className="empty-state">{t('relief.error')}</div>
      ) : (
        <div className="relief-grid">
          {items.map((item) => (
            <article key={item._id} className="relief-card">
              <div className="relief-card-top">
                <span className="relief-icon">
                  <PackageCheck size={19} />
                </span>
                <StatusBadge status={item.status} />
              </div>
              <span className="eyebrow-small">
                {needLabelKeys[item.needType] ? t(needLabelKeys[item.needType]) : item.needType} ·{' '}
                {t(`priority.${item.priority}`)}
              </span>
              <h2>{item.title}</h2>
              <p>{item.description}</p>
              <div className="relief-location">
                <MapPin size={14} />
                {item.locationLabel} · {item.district}
              </div>
              {item.quantity && (
                <div className="quantity-pill">
                  {t('relief.quantity')} {item.quantity}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
