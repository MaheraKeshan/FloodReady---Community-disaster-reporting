import { FormEvent, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { ArrowLeft, CheckCircle2, ImagePlus, MapPin, ShieldAlert } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { createIncident, getApiErrorMessage } from '../api';
import LocationPicker from '../components/LocationPicker';
import { useLanguage } from '../i18n';

const types = [
  'road_flooding',
  'rising_water',
  'landslide',
  'road_obstruction',
  'infrastructure_damage',
  'other',
] as const;
const MAX_PHOTOS = 3;
const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
const PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export default function ReportPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [values, setValues] = useState({
    title: '',
    description: '',
    category: 'road_flooding',
    district: '',
    locationLabel: '',
    latitude: '',
    longitude: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [evidence, setEvidence] = useState<File[]>([]);
  const previews = useMemo(
    () => evidence.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [evidence],
  );
  useEffect(
    () => () => previews.forEach((preview) => URL.revokeObjectURL(preview.url)),
    [previews],
  );
  const update = (key: string, value: string) =>
    setValues((current) => ({ ...current, [key]: value }));

  function selectEvidence(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = '';
    if (evidence.length + selected.length > MAX_PHOTOS) {
      setError(t('form.photoLimit'));
      return;
    }
    if (selected.some((file) => !PHOTO_TYPES.has(file.type))) {
      setError(t('form.photoType'));
      return;
    }
    if (selected.some((file) => file.size > MAX_PHOTO_SIZE)) {
      setError(t('form.photoSize'));
      return;
    }
    setError('');
    setEvidence((current) => [...current, ...selected]);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (!values.latitude || !values.longitude) {
      setError(t('form.selectLocation'));
      return;
    }
    setBusy(true);
    try {
      const item = await createIncident(
        {
          ...values,
          latitude: Number(Number(values.latitude).toFixed(3)),
          longitude: Number(Number(values.longitude).toFixed(3)),
        },
        evidence,
      );
      setSent(true);
      setTimeout(() => navigate(`/reports/${item._id}`), 1000);
    } catch (error: unknown) {
      setError(getApiErrorMessage(error, t('form.reportError')));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="wrap page-main form-page">
      <Link to="/" className="back-link">
        <ArrowLeft size={15} /> {t('report.back')}
      </Link>
      <div className="page-heading">
        <span className="eyebrow-small">{t('report.eyebrow')}</span>
        <h1>{t('report.title')}</h1>
        <p>{t('report.intro')}</p>
      </div>
      {sent ? (
        <div className="success-panel">
          <CheckCircle2 size={30} />
          <h2>{t('report.successTitle')}</h2>
          <p>{t('report.successCopy')}</p>
        </div>
      ) : (
        <div className="form-layout">
          <form className="form-card" onSubmit={submit}>
            <div className="form-card-head">
              <span className="step-number">01</span>
              <div>
                <h2>{t('report.details')}</h2>
                <p>{t('form.required')}</p>
              </div>
            </div>
            <div className="field-grid">
              <label className="field">
                <span>{t('form.reportTitle')}</span>
                <input
                  required
                  minLength={5}
                  maxLength={100}
                  value={values.title}
                  onChange={(event) => update('title', event.target.value)}
                  placeholder={t('form.exampleFlood')}
                />
              </label>
              <label className="field">
                <span>{t('form.type')}</span>
                <select
                  value={values.category}
                  onChange={(event) => update('category', event.target.value)}
                >
                  {types.map((type) => (
                    <option key={type} value={type}>
                      {t(`category.${type}`)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>{t('form.district')}</span>
                <input
                  required
                  maxLength={80}
                  value={values.district}
                  onChange={(event) => update('district', event.target.value)}
                  placeholder={t('form.exampleDistrict')}
                />
              </label>
              <label className="field">
                <span>{t('form.landmark')}</span>
                <input
                  required
                  maxLength={140}
                  value={values.locationLabel}
                  onChange={(event) => update('locationLabel', event.target.value)}
                  placeholder={t('form.landmarkHelp')}
                />
              </label>
            </div>
            <div className="field">
              <span>{t('form.location')}</span>
              <LocationPicker
                value={
                  values.latitude && values.longitude
                    ? { latitude: Number(values.latitude), longitude: Number(values.longitude) }
                    : null
                }
                onChange={(point) => {
                  update('latitude', point ? String(point.latitude) : '');
                  update('longitude', point ? String(point.longitude) : '');
                }}
              />
              <small>{t('form.locationHelp')}</small>
            </div>
            <label className="field">
              <span>{t('form.observed')}</span>
              <textarea
                required
                minLength={15}
                maxLength={1000}
                rows={5}
                value={values.description}
                onChange={(event) => update('description', event.target.value)}
                placeholder={t('form.observedHelp')}
              />
              <small>
                {values.description.length}/1000 {t('form.characters')}
              </small>
            </label>
            <section className="evidence-upload" aria-labelledby="evidence-heading">
              <div className="evidence-placeholder">
                <ImagePlus size={20} />
                <div>
                  <strong id="evidence-heading">{t('form.photo')}</strong>
                  <span>{t('form.photoHelp')}</span>
                </div>
              </div>
              <label className="button button-secondary evidence-select">
                <ImagePlus size={16} />
                {t('form.choosePhotos')}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={busy || evidence.length >= MAX_PHOTOS}
                  onChange={selectEvidence}
                />
              </label>
              {evidence.length > 0 && (
                <div className="evidence-preview-grid">
                  {previews.map(({ file, url }, index) => (
                    <article
                      className="evidence-preview"
                      key={`${file.name}-${file.lastModified}-${index}`}
                    >
                      <img src={url} alt={file.name} />
                      <span title={file.name}>{file.name}</span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          setEvidence((current) =>
                            current.filter((_, itemIndex) => itemIndex !== index),
                          )
                        }
                      >
                        {t('form.removePhoto')}
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </section>
            <label className="consent-check">
              <input type="checkbox" required />
              <span>{t('form.consentReport')}</span>
            </label>
            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}
            <button type="submit" disabled={busy} className="button button-primary submit-button">
              {busy ? t('form.submitting') : t('form.submitReport')} <MapPin size={15} />
            </button>
          </form>
          <aside className="form-side">
            <div className="side-safety">
              <span className="side-safety-icon">
                <ShieldAlert size={20} />
              </span>
              <h3>{t('form.safetyTitle')}</h3>
              <ul>
                <li>{t('form.safety1')}</li>
                <li>{t('form.safety2')}</li>
                <li>{t('form.safety3')}</li>
                <li>{t('form.safety4')}</li>
              </ul>
              <a href="https://www.dmc.gov.lk/" target="_blank" rel="noreferrer">
                {t('home.official')} ↗
              </a>
            </div>
            <div className="side-note">
              <strong>{t('form.infoQuality')}</strong>
              <p>{t('form.infoQualityCopy')}</p>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
