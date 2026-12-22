'use client';
import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Download, ShieldCheck, Users, FolderHeart, FileCheck2 } from 'lucide-react';
import { useApp } from '@/components/provider';
import { PageHead, Notice, Empty, downloadCsv } from '@/components/common';
import { Button } from '@/components/ui/button';
export default function Impact() {
  const { t, communities, reports, projects, mode } = useApp();
  const [state, setState] = useState(''),
    [district, setDistrict] = useState(''),
    [project, setProject] = useState(''),
    [since, setSince] = useState('');
  const selected = projects.find((p) => p.id === project);
  const matches = (x: { state: string; district: string }) =>
    (!state || x.state === state) && (!district || x.district === district);
  const p = projects.filter(
    (x) =>
      matches(x) &&
      (!project || x.id === project) &&
      (!since || x.created_at.slice(0, 10) >= since),
  );
  const c = communities.filter(
    (x) =>
      matches(x) &&
      (!selected || x.id === selected.community_id) &&
      (!since || x.updatedAt.slice(0, 10) >= since),
  );
  const r = reports.filter(
    (x) =>
      matches(x) &&
      (!selected || (x.state === selected.state && x.district === selected.district)) &&
      (!since || x.created_at.slice(0, 10) >= since),
  );
  const verified = r.filter((x) => x.status === 'verified' && !x.is_demo).length;
  const completed = p.filter((x) => x.status === 'completed' && x.approved && !x.is_demo);
  const people = completed.reduce((sum, x) => sum + (x.verified_beneficiaries ?? 0), 0);
  const data = [
    { name: t('RE2 records', 'Rekod RE2'), count: c.length },
    { name: t('Validated reports', 'Laporan disahkan'), count: verified },
    { name: t('Proposed', 'Dicadangkan'), count: p.filter((x) => x.status === 'proposed').length },
    { name: t('Completed', 'Selesai'), count: completed.length },
  ];
  function exportData() {
    downloadCsv(
      'enerreach-impact-summary.csv',
      data.map((d) => ({
        metric: d.name,
        count: d.count,
        state: state || 'all',
        district: district || 'all',
        project: project || 'all',
        since: since || 'all',
        workspace: mode,
        scope: 'records visible to current account; date filters use created/updated date',
        source: 'EnerReach workspace records',
        generated: new Date().toISOString(),
        uncertainty:
          'Not national coverage; report counts permission-scoped; beneficiaries may overlap across projects',
      })),
    );
  }
  return (
    <>
      <PageHead
        eyebrow={t('ACCOUNTABILITY IN ACTION', 'AKAUNTABILITI DALAM TINDAKAN')}
        title={t('Progress you can trace.', 'Kemajuan yang boleh dijejak.')}
        description={t(
          'See what has been assessed, proposed and independently verified.',
          'Lihat apa yang telah dinilai, dicadangkan dan disahkan secara bebas.',
        )}
        action={
          <Button variant="outline" onClick={exportData}>
            <Download size={17} />
            {t('Export summary', 'Eksport ringkasan')}
          </Button>
        }
      />
      <div className="filter-bar">
        <label>
          {t('State', 'Negeri')}
          <select
            value={state}
            onChange={(e) => {
              setState(e.target.value);
              setDistrict('');
              setProject('');
            }}
          >
            <option value="">Sabah</option>
          </select>
        </label>
        <label>
          {t('District', 'Daerah')}
          <select value={district} onChange={(e) => setDistrict(e.target.value)}>
            <option value="">{t('All districts', 'Semua daerah')}</option>
            {[
              ...new Set(
                [...communities, ...projects, ...reports]
                  .filter((x) => !state || x.state === state)
                  .map((x) => x.district),
              ),
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          {t('Project', 'Projek')}
          <select value={project} onChange={(e) => setProject(e.target.value)}>
            <option value="">{t('All projects', 'Semua projek')}</option>
            {projects.filter(matches).map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('Recorded / updated since', 'Direkod / dikemas kini sejak')}
          <input type="date" value={since} onChange={(e) => setSince(e.target.value)} />
        </label>
      </div>
      <Notice>
        {t(
          'Counts reflect records visible to your account, not nationwide totals. Projected benefits are not counted as verified impact. Report counts are permission-scoped; community dates use the last update.',
          'Kiraan mencerminkan rekod yang dapat dilihat oleh akaun anda, bukan jumlah seluruh negara. Manfaat unjuran tidak dikira sebagai impak disahkan. Kiraan laporan tertakluk pada kebenaran; tarikh komuniti menggunakan kemas kini terakhir.',
        )}
      </Notice>
      <div className="stat-grid four">
        {[
          [Users, c.length, 'Sabah village records', 'Rekod kampung Sabah'],
          [FileCheck2, verified, 'Validated reports', 'Laporan disahkan'],
          [FolderHeart, completed.length, 'Verified completions', 'Penyelesaian disahkan'],
          [ShieldCheck, people, 'Verified beneficiaries*', 'Penerima manfaat disahkan*'],
        ].map(([Icon, count, en, ms]) => {
          const I = Icon as typeof Users;
          return (
            <div className="stat-card" key={en as string}>
              <div>
                <span>{t(en as string, ms as string)}</span>
                <strong>{count as number}</strong>
              </div>
              <I size={22} />
            </div>
          );
        })}
      </div>
      <div className="detail-grid">
        <section className="panel panel-body">
          <h2>{t('From understanding to action', 'Daripada pemahaman kepada tindakan')}</h2>
          <p className="muted">
            {mode === 'demo'
              ? t(
                  'Synthetic assessed/proposed counts; no verified real-world impact.',
                  'Kiraan dinilai/dicadangkan sintetik; tiada impak dunia sebenar disahkan.',
                )
              : t('Current workspace records', 'Rekod ruang semasa')}
          </p>
          <div className="chart">
            <ResponsiveContainer width="100%" height={290}>
              <BarChart data={data} accessibilityLayer>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar
                  dataKey="count"
                  name={t('Records', 'Rekod')}
                  fill="#168b67"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={54}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <details>
            <summary>{t('Accessible chart data', 'Data carta boleh diakses')}</summary>
            <table>
              <tbody>
                {data.map((d) => (
                  <tr key={d.name}>
                    <th>{d.name}</th>
                    <td>{d.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </section>
        <section className="panel panel-body">
          <h2>{t('Measured changes', 'Perubahan diukur')}</h2>
          <Empty
            title={t('Evidence before impact claims', 'Bukti sebelum dakwaan impak')}
            description={t(
              'No paired before-and-after measurements with a documented baseline are available for this view. Generation and emissions totals are withheld.',
              'Tiada ukuran sebelum dan selepas berpasangan dengan garis dasar berdokumen tersedia. Jumlah penjanaan dan pelepasan tidak dipaparkan.',
            )}
          />
        </section>
      </div>
      <p className="text-sm muted">
        {t(
          '*Sum of verified project beneficiaries, not unique people across projects. No verified people are counted from demo records.',
          '*Jumlah penerima manfaat projek disahkan, bukan orang unik merentas projek. Tiada orang disahkan dikira daripada rekod demo.',
        )}
      </p>
    </>
  );
}
