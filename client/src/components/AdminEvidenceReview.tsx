import { useEffect, useState } from 'react';
import { Eye, X } from 'lucide-react';
import { getAdminEvidencePhoto, getAdminIncidentEvidence } from '../api';
import type { IncidentEvidence } from '../types';
import { useLanguage } from '../i18n';

function PrivateEvidencePhoto({
  incidentId,
  evidence,
  index,
}: {
  incidentId: string;
  evidence: IncidentEvidence;
  index: number;
}) {
  const { t } = useLanguage();
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl = '';
    getAdminEvidencePhoto(incidentId, evidence.id)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [evidence.id, incidentId]);

  if (failed)
    return (
      <p className="evidence-photo-error" role="alert">
        {t('admin.photoError')}
      </p>
    );
  if (!url)
    return (
      <div className="evidence-photo-loading" aria-busy="true">
        {t('admin.photosLoading')}
      </div>
    );
  return (
    <img className="evidence-review-photo" src={url} alt={`${t('admin.photos')} ${index + 1}`} />
  );
}

export default function AdminEvidenceReview({
  incidentId,
  count,
}: {
  incidentId: string;
  count: number;
}) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [photos, setPhotos] = useState<IncidentEvidence[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  async function showPhotos() {
    setOpen(true);
    setLoading(true);
    setError(false);
    try {
      setPhotos(await getAdminIncidentEvidence(incidentId));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {count > 0 && (
        <button
          type="button"
          className="action-button evidence-review-trigger"
          onClick={showPhotos}
        >
          <Eye size={14} />
          {t('admin.reviewPhotos')} ({count})
        </button>
      )}
      {open && (
        <div
          className="evidence-modal"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <section
            className="evidence-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`evidence-title-${incidentId}`}
          >
            <header>
              <h2 id={`evidence-title-${incidentId}`}>{t('admin.photos')}</h2>
              <button
                type="button"
                className="icon-button"
                aria-label={t('admin.closePhotos')}
                onClick={() => setOpen(false)}
              >
                <X size={18} />
              </button>
            </header>
            {loading ? (
              <p>{t('admin.photosLoading')}</p>
            ) : error ? (
              <p className="evidence-photo-error" role="alert">
                {t('admin.photosError')}
              </p>
            ) : photos.length === 0 ? (
              <p>{t('admin.noPhotos')}</p>
            ) : (
              <div className="evidence-review-grid">
                {photos.map((photo, index) => (
                  <PrivateEvidencePhoto
                    key={photo.id}
                    incidentId={incidentId}
                    evidence={photo}
                    index={index}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
