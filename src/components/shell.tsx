'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Map,
  MessageSquareWarning,
  Leaf,
  ChartNoAxesColumnIncreasing,
  FolderHeart,
  MessagesSquare,
  Ellipsis,
  Languages,
  Database,
  Zap,
  WifiOff,
  PanelTop,
} from 'lucide-react';
import { useApp } from './provider';
export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="EnerReach home">
      <span className="logo-mark">
        <Leaf size={27} />
        <Zap size={13} className="logo-bolt" fill="currentColor" />
      </span>
      <span>
        Ener<span className="green">Reach</span>
        <small>SABAH</small>
      </span>
    </Link>
  );
}
export function Shell({ children }: { children: React.ReactNode }) {
  const { t, locale, setLocale, mode, setMode, online } = useApp();
  const path = usePathname();
  const nav = [
    ['/', Home, t('Overview', 'Gambaran')],
    ['/map/', Map, t('Energy map', 'Peta tenaga')],
    ['/report/', MessageSquareWarning, t('Community reports', 'Laporan komuniti')],
    ['/ranking/', ChartNoAxesColumnIncreasing, t('Priority ranking', 'Keutamaan')],
    ['/projects/', FolderHeart, t('Project connect', 'Projek')],
    ['/assistant/', MessagesSquare, t('Energy assistant', 'Pembantu tenaga')],
    ['/impact/', PanelTop, t('Impact dashboard', 'Papan pemuka impak')],
  ] as const;
  return (
    <>
      <a className="skip-link" href="#main">
        {t('Skip to content', 'Langkau ke kandungan')}
      </a>
      <aside className="sidebar">
        <Logo />
        <div className="nav-label">{t('YOUR WORKSPACE', 'RUANG KERJA ANDA')}</div>
        <nav aria-label="Main">
          {nav.map(([href, Icon, label]) => (
            <Link
              key={href}
              href={href}
              className={
                path === href || path === href.slice(0, -1) ? 'nav-link active' : 'nav-link'
              }
            >
              <Icon size={20} />
              {label}
              {href === '/assistant/' && <span className="tiny-tag">FAQ</span>}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="purpose">
            <span className="purpose-icon">
              <Leaf size={22} />
            </span>
            <strong>{t('Small steps. Lasting change.', 'Langkah kecil. Perubahan kekal.')}</strong>
            <p>
              {t(
                'Better energy begins with understanding communities.',
                'Tenaga lebih baik bermula dengan memahami komuniti.',
              )}
            </p>
          </div>
          <Link className="nav-link" href="/sources/">
            <Database size={18} />
            {t('Data & transparency', 'Data & ketelusan')}
          </Link>
          <div className="sidebar-foot">Mapping Needs, Powering Communities.</div>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="mobile-logo">
            <Logo />
          </div>
          <div className="breadcrumb">
            {t('Community energy workspace', 'Ruang tenaga komuniti')}
            <span>/</span>
            <strong>Sabah</strong>
          </div>
          <div className="header-actions">
            <button
              className="language"
              onClick={() => setLocale(locale === 'en' ? 'ms' : 'en')}
              aria-label={t('Switch to Bahasa Malaysia', 'Tukar kepada English')}
            >
              <Languages size={17} />
              {locale === 'en' ? 'EN' : 'BM'}
            </button>
          </div>
        </header>
        <div className="modebar">
          <span>
            <span className={`status-dot ${mode === 'demo' ? 'amber' : ''}`} />
            {mode === 'demo'
              ? t('DEMO WORKSPACE', 'RUANG DEMO')
              : t('LIVE WORKSPACE', 'RUANG LANGSUNG')}
            <span className="mode-explain">
              {mode === 'demo'
                ? t(
                    'Synthetic communities. Real possibilities.',
                    'Komuniti sintetik. Kemungkinan sebenar.',
                  )
                : t(
                    'Published RE2 research records; current status may differ',
                    'Rekod penyelidikan RE2 diterbitkan; status semasa mungkin berbeza',
                  )}
            </span>
          </span>
          <button onClick={() => setMode(mode === 'demo' ? 'live' : 'demo')}>
            {mode === 'demo'
              ? t('View live data', 'Lihat data langsung')
              : t('Explore demo', 'Teroka demo')}
          </button>
        </div>
        {!online && (
          <div className="notice">
            <WifiOff size={17} />
            {t(
              'Offline. Drafts are saved on this device. Maps may be unavailable.',
              'Luar talian. Draf disimpan pada peranti ini. Peta mungkin tidak tersedia.',
            )}
          </div>
        )}
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <footer>
          {t(
            'Built for communities. Grounded in evidence.',
            'Dibina untuk komuniti. Berasaskan bukti.',
          )}
          <Link href="/sources/">{t('Sources & methodology', 'Sumber & metodologi')}</Link>
        </footer>
      </div>
      <nav className="bottom-nav" aria-label="Mobile">
        {[
          ['/', Home, t('Home', 'Utama')],
          ['/map/', Map, t('Map', 'Peta')],
          ['/report/', MessageSquareWarning, t('Report', 'Lapor')],
          ['/projects/', Leaf, t('Projects', 'Projek')],
          ['/more/', Ellipsis, t('More', 'Lagi')],
        ].map(([href, Icon, label]) => {
          const I = Icon as typeof Home;
          return (
            <Link
              key={href as string}
              href={href as string}
              className={path === href ? 'active' : ''}
            >
              <I size={21} />
              <span>{label as string}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
