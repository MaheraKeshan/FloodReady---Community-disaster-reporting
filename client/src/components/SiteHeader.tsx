import { Link, NavLink } from 'react-router-dom';
import { ArrowUpRight, MapPinned, Menu, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../i18n';
export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { language, setLanguage, t } = useLanguage();
  return (
    <header className="site-header wrap">
      <Link to="/" className="brand" aria-label="FloodReady home">
        <span className="brand-mark">
          <MapPinned size={18} />
        </span>
        <span>
          Flood<span>Ready</span>
          <small>{t('brand.tagline')}</small>
        </span>
      </Link>
      <button className="mobile-menu" aria-label="Toggle navigation" onClick={() => setOpen(!open)}>
        <Menu size={21} />
      </button>
      <nav className={open ? 'main-nav nav-open' : 'main-nav'} aria-label="Main navigation">
        <NavLink to="/" end onClick={() => setOpen(false)}>
          {t('nav.map')}
        </NavLink>
        <NavLink to="/relief" onClick={() => setOpen(false)}>
          {t('nav.assistance')}
        </NavLink>
        <a href="https://www.dmc.gov.lk/" target="_blank" rel="noreferrer">
          {t('nav.alerts')} <ArrowUpRight size={13} />
        </a>
      </nav>
      <label className="language-picker">
        <span>{t('language.label')}</span>
        <select
          aria-label={t('language.label')}
          value={language}
          onChange={(event) => setLanguage(event.target.value as 'en' | 'si' | 'ta')}
        >
          <option value="en">English</option>
          <option value="si">සිංහල</option>
          <option value="ta">தமிழ்</option>
        </select>
      </label>
      <Link to="/report" className="button button-primary header-cta">
        {t('nav.report')} <ArrowUpRight size={15} />
      </Link>
      <Link to="/admin" className="admin-link" title="Moderator sign in">
        <ShieldCheck size={17} />
      </Link>
    </header>
  );
}
