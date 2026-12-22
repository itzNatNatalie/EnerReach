'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Download, ListFilter } from 'lucide-react';
import { useApp } from '@/components/provider';
import { priority } from '@/domain/scoring';
import { PageHead, Notice, Empty, downloadCsv } from '@/components/common';
import { Button } from '@/components/ui/button';

export default function Ranking() {
  const { t, communities } = useApp();
  const [view, setView] = useState<'need' | 'implementation'>('need');
  const rows = communities
    .map((c) => ({ c, screen: priority(c) }))
    .sort((a, b) => {
      const needOrder = { 'documented-challenge': 0, 'reported-concern': 1, 'review-needed': 2 };
      const implementationOrder = { 'study-location': 0, 'source-screened': 1, 'needs-survey': 2 };
      const order = view === 'need'
        ? needOrder[a.screen.need] - needOrder[b.screen.need]
        : implementationOrder[a.screen.implementation] - implementationOrder[b.screen.implementation];
      return order || a.c.district.localeCompare(b.c.district) || a.c.name.localeCompare(b.c.name);
    });
  const category = (screen: ReturnType<typeof priority>) => view === 'need'
    ? screen.need === 'documented-challenge'
      ? t('Documented access challenge · 2022', 'Cabaran akses didokumenkan · 2022')
      : screen.need === 'reported-concern'
        ? t('Reported concern', 'Kebimbangan dilaporkan')
        : t('Status needs review', 'Status perlu disemak')
    : screen.implementation === 'study-location'
      ? t('RE2 study location', 'Lokasi kajian RE2')
      : screen.implementation === 'source-screened'
        ? t('RE2 system category available', 'Kategori sistem RE2 tersedia')
        : t('Resource survey needed', 'Tinjauan sumber diperlukan');
  const exportRows = () => downloadCsv('enerreach-categorical-screening.csv', rows.map(({ c, screen }) => ({
    village: c.name, district: c.district, state: 'Sabah',
    need_category: screen.need, implementation_category: screen.implementation,
    re2_system_category: c.publishedSystem ?? 'unavailable',
    available_evidence: screen.available.join('; '), missing_evidence: screen.missing.join('; '),
    source: c.source, source_date: c.updatedAt, source_url: c.sources?.[0]?.source_url ?? '',
    verification: c.verified ? 'verified' : 'not independently reverified',
    is_demo: c.isDemo, uncertainty: '2022 research categories; current site status and feasibility require verification',
  })));
  return <>
    <PageHead
      eyebrow={t('SOURCE-BASED SCREENING', 'SARINGAN BERASASKAN SUMBER')}
      title={t('Community priority screening', 'Saringan keutamaan komuniti')}
      description={t('Explore documented needs and preliminary implementation evidence without unsupported numerical rankings.', 'Teroka keperluan didokumenkan dan bukti pelaksanaan awal tanpa kedudukan angka yang tidak disokong.')}
      action={<Button variant="outline" onClick={exportRows} disabled={!rows.length}><Download size={17} />{t('Export CSV', 'Eksport CSV')}</Button>}
    />
    <Notice>{t('These categories group records by evidence. They do not rank communities against each other. Remoteness and cost never reduce a community’s need category. The RE2 map is from 2022 and needs current verification.', 'Kategori ini mengumpulkan rekod mengikut bukti. Ia tidak menyusun komuniti mengikut kedudukan. Keterpencilan dan kos tidak mengurangkan kategori keperluan komuniti. Peta RE2 ialah dari 2022 dan memerlukan pengesahan semasa.')}</Notice>
    <div className="tabs">
      <button className={view === 'need' ? 'selected' : ''} onClick={() => setView('need')}>{t('Need urgency', 'Keperluan mendesak')}</button>
      <button className={view === 'implementation' ? 'selected' : ''} onClick={() => setView('implementation')}>{t('Implementation evidence', 'Bukti pelaksanaan')}</button>
    </div>
    <div className="detail-grid">
      <section className="panel">
        <div className="table-scroll"><table>
          <thead><tr>
            <th>{t('Village', 'Kampung')}</th><th>{t('District', 'Daerah')}</th>
            <th>{t('Screening category', 'Kategori saringan')}</th><th>{t('RE2 preliminary system', 'Sistem awal RE2')}</th>
            <th>{t('Evidence available', 'Bukti tersedia')}</th>
          </tr></thead>
          <tbody>{rows.map(({ c, screen }) => <tr key={c.id}>
            <td><Link className="table-link" href={`/community/?id=${c.id}`}>{c.name}</Link><small>{c.isDemo ? 'DEMO' : 'Sabah RE2, 2022'}</small></td>
            <td>{c.district}</td>
            <td><span className={`badge ${screen.need === 'documented-challenge' && view === 'need' ? 'red' : screen.implementation === 'study-location' && view === 'implementation' ? 'mint' : 'amber'}`}>{category(screen)}</span></td>
            <td>{c.publishedSystem ?? t('Unavailable', 'Tidak tersedia')}</td>
            <td>{screen.available.length ? screen.available.join(' · ') : t('Needs source review', 'Perlu semakan sumber')}</td>
          </tr>)}</tbody>
        </table></div>
        {!rows.length && <Empty title={t('No source records available', 'Tiada rekod sumber tersedia')} description={t('Retry the live RE2 source or explore the labelled demo.', 'Cuba semula sumber RE2 langsung atau teroka demo berlabel.')} />}
      </section>
      <aside className="panel panel-body">
        <h2><ListFilter size={20} /> {t('Category rules', 'Peraturan kategori')}</h2>
        <p>{t('Documented access challenge: the RE2 status layer classified the village as unelectrified in 2022. Reported concern: access is marked none or partial in the record; check its evidence label. Status needs review: no exact status match; name variants are possible.', 'Cabaran akses didokumenkan: lapisan status RE2 mengelaskan kampung sebagai belum dielektrik pada 2022. Kebimbangan dilaporkan: akses ditandakan tiada atau separa dalam rekod; semak label buktinya. Status perlu disemak: tiada padanan status tepat; nama varian mungkin wujud.')}</p>
        <p>{t('RE2 study location means the village matches its published feasibility-study point layer. RE2 system category available means only a preliminary technology category exists. Neither label confirms construction or engineering feasibility.', 'Lokasi kajian RE2 bermaksud kampung sepadan dengan lapisan titik kajian kebolehlaksanaan yang diterbitkan. Kategori sistem RE2 tersedia bermaksud hanya kategori teknologi awal wujud. Tiada label mengesahkan pembinaan atau kebolehlaksanaan kejuruteraan.')}</p>
        <p className="muted">{t('Use the village profile to inspect source links, missing measurements and publication date before planning.', 'Gunakan profil kampung untuk memeriksa pautan sumber, ukuran yang tiada dan tarikh penerbitan sebelum merancang.')}</p>
      </aside>
    </div>
  </>;
}
