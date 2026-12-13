import { ReactNode } from 'react';
import SiteHeader from './SiteHeader';
import { useLanguage } from '../i18n';
import '../styles/site-glass.css';
export default function AppShell({ children }: { children: ReactNode }) {
  const demo = import.meta.env.VITE_DEMO_MODE === 'true';
  const { t } = useLanguage();
  return (
    <div className="public-site">
      <SiteHeader />
      {demo && (
        <div className="demo-banner">
          <strong>DEMO MODE</strong> {t('banner.demo')}
        </div>
      )}
      {children}
      <footer className="site-footer wrap">
        <span>{t('footer.community')}</span>
        <span>{t('footer.safety')}</span>
        <a href="https://www.dmc.gov.lk/" target="_blank" rel="noreferrer">
          {t('footer.dmc')}
        </a>
      </footer>
    </div>
  );
}
