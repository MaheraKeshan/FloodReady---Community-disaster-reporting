import { FormEvent, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, HandHeart } from 'lucide-react';
import { createReliefRequest, getApiErrorMessage } from '../api';
import { useLanguage } from '../i18n';

const needs = [
  ['water', 'Water'],
  ['food', 'Food'],
  ['shelter', 'Shelter'],
  ['transport', 'Transport'],
  ['medical', 'Medical supplies'],
  ['hygiene', 'Hygiene supplies'],
  ['other', 'Other'],
] as const;

export default function ReliefFormPage() {
  const { t } = useLanguage();
  const [values, setValues] = useState({
    title: '',
    description: '',
    needType: 'Water',
    district: '',
    locationLabel: '',
    quantity: '',
    priority: 'soon' as 'normal' | 'soon' | 'urgent',
  });
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const update = (key: string, value: string) =>
    setValues((current) => ({ ...current, [key]: value }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await createReliefRequest(values);
      setDone(true);
      setTimeout(() => navigate('/relief'), 1200);
    } catch (error: unknown) {
      setError(getApiErrorMessage(error, t('relief.errorSubmit')));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="wrap page-main form-page">
      <Link to="/relief" className="back-link">
        <ArrowLeft size={15} /> {t('relief.back')}
      </Link>
      <div className="page-heading">
        <span className="eyebrow-small">{t('relief.formEyebrow')}</span>
        <h1>{t('relief.formTitle')}</h1>
        <p>{t('relief.formIntro')}</p>
      </div>
      {done ? (
        <div className="success-panel">
          <HandHeart size={28} />
          <h2>{t('relief.successTitle')}</h2>
          <p>{t('relief.successCopy')}</p>
        </div>
      ) : (
        <form className="form-card narrow-form" onSubmit={submit}>
          <label className="field">
            <span>{t('relief.requestTitle')}</span>
            <input
              required
              minLength={4}
              maxLength={100}
              value={values.title}
              onChange={(event) => update('title', event.target.value)}
              placeholder={t('relief.exampleTitle')}
            />
          </label>
          <div className="field-grid">
            <label className="field">
              <span>{t('relief.needType')}</span>
              <select
                value={values.needType}
                onChange={(event) => update('needType', event.target.value)}
              >
                {needs.map(([key, english]) => (
                  <option key={key} value={english}>
                    {t(`need.${key}`)}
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
                placeholder={t('relief.districtPlaceholder')}
              />
            </label>
          </div>
          <label className="field">
            <span>{t('relief.area')}</span>
            <input
              required
              maxLength={140}
              value={values.locationLabel}
              onChange={(event) => update('locationLabel', event.target.value)}
              placeholder={t('relief.locationPlaceholder')}
            />
          </label>
          <label className="field">
            <span>{t('relief.quantityOptional')}</span>
            <input
              maxLength={100}
              value={values.quantity}
              onChange={(event) => update('quantity', event.target.value)}
              placeholder={t('relief.quantityPlaceholder')}
            />
          </label>
          <label className="field">
            <span>{t('relief.details')}</span>
            <textarea
              required
              minLength={10}
              maxLength={700}
              rows={4}
              value={values.description}
              onChange={(event) => update('description', event.target.value)}
              placeholder={t('relief.detailsPlaceholder')}
            />
          </label>
          <label className="field">
            <span>{t('relief.urgency')}</span>
            <select
              value={values.priority}
              onChange={(event) =>
                update('priority', event.target.value as 'normal' | 'soon' | 'urgent')
              }
            >
              <option value="normal">{t('relief.normal')}</option>
              <option value="soon">{t('relief.soon')}</option>
              <option value="urgent">{t('relief.urgent')}</option>
            </select>
          </label>
          <label className="consent-check">
            <input type="checkbox" required />
            <span>{t('relief.consent')}</span>
          </label>
          {error && <div className="form-error">{error}</div>}
          <button className="button button-primary submit-button" disabled={busy}>
            {busy ? t('form.submitting') : t('relief.submit')}
          </button>
        </form>
      )}
    </main>
  );
}
