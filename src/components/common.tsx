'use client';
import Link from 'next/link';
import { Info, Search, MapPin, ArrowUpRight, Inbox, LoaderCircle } from 'lucide-react';
import { useApp } from './provider';
import type { Community } from '@/domain/types';
export function PageHead({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="page-head">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
export function Notice({
  children,
  tone = 'info',
}: {
  children: React.ReactNode;
  tone?: 'info' | 'warning' | 'success' | 'error';
}) {
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`notice ${tone}`}>
      <Info size={18} />
      <div>{children}</div>
    </div>
  );
}
export function Empty({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="empty">
      <Inbox size={34} />
      <h3>{title}</h3>
      <p>{description}</p>
      {children}
    </div>
  );
}
export function Loading() {
  const { t } = useApp();
  return (
    <div className="empty" role="status">
      <LoaderCircle className="spin" />
      {t('Loading records…', 'Memuatkan rekod…')}
    </div>
  );
}
export function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (s: string) => void;
  placeholder: string;
}) {
  return (
    <label className="search-input">
      <Search size={18} />
      <span className="sr-only">{placeholder}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </label>
  );
}
export function AccessBadge({ access }: { access: Community['access'] }) {
  const { t } = useApp();
  return (
    <span
      className={`badge ${access === 'none' ? 'red' : access === 'partial' ? 'amber' : access === 'reliable' ? 'mint' : 'gray'}`}
    >
      {access === 'none'
        ? t('Limited access', 'Akses terhad')
        : access === 'partial'
          ? t('Partial access', 'Akses separa')
          : access === 'reliable'
            ? t('Reliable access', 'Akses stabil')
            : t('Not assessed', 'Belum dinilai')}
    </span>
  );
}
export function CommunityCard({ c }: { c: Community }) {
  const { t } = useApp();
  return (
    <Link className="community-card" href={`/community/?id=${c.id}`}>
      <div className="community-symbol">
        <MapPin size={21} />
      </div>
      <div className="grow">
        <div className="row-between">
          <h3>{c.name}</h3>
          <ArrowUpRight size={17} />
        </div>
        <p>
          {c.district}, {c.state}
        </p>
        <div className="row">
          {c.challengeStatus === 'documented' ? <span className="badge red">{t('RE2 access challenge · 2022', 'Cabaran akses RE2 · 2022')}</span> : c.challengeStatus === 'assessment' ? <span className="badge amber">{t('Further assessment', 'Penilaian lanjut')}</span> : <AccessBadge access={c.access} />}
          <span className="muted text-sm">
            {c.households ?? '—'} {t('households', 'isi rumah')}
          </span>
        </div>
      </div>
    </Link>
  );
}
export function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escape = (v: unknown) => {
    let s = String(v ?? '');
    if (/^[=+@\-\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const csv = [
    headers.map(escape).join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
