'use client';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Sun, Waves, Network, Calculator, CheckCircle2, BatteryCharging } from 'lucide-react';
import { z } from 'zod';
import { useApp } from '@/components/provider';
import { recommend, estimate, estimateSchema } from '@/domain/scoring';
import { PageHead, Notice, Empty, Loading, downloadCsv } from '@/components/common';
import { Button } from '@/components/ui/button';
import { localizeLabel } from '@/lib/labels';
function Recommendations() {
  const { t, communities, loading, locale } = useApp();
  const id = useSearchParams().get('id');
  const c = communities.find((c) => c.id === id);
  const [result, setResult] = useState<
      (ReturnType<typeof estimate> & z.infer<typeof estimateSchema>) | null
    >(null),
    [error, setError] = useState('');
  if (loading) return <Loading />;
  if (!c)
    return (
      <Empty
        title={t('Select a community first', 'Pilih komuniti dahulu')}
        description={t('Recommendations need source inputs.', 'Cadangan memerlukan input sumber.')}
      >
        <Link className="button button-primary" href="/map/">
          {t('Explore map', 'Teroka peta')}
        </Link>
      </Empty>
    );
  const results = recommend(c);
  const leading = results.find((r) => r.category === 'source-indicated') ?? results.find((r) => r.category === 'possible');
  const categoryLabel = (category: string) => category === 'source-indicated'
    ? t('RE2-indicated option', 'Pilihan ditunjukkan RE2')
    : category === 'possible'
      ? t('Possible option', 'Pilihan berpotensi')
      : t('Needs site survey', 'Perlu tinjauan tapak');
  return (
    <>
      <Link className="text-link back" href={`/community/?id=${c.id}`}>
        ‹ {c.name}
      </Link>
      <PageHead
        eyebrow={t('EXPLAINABLE DECISION SUPPORT', 'SOKONGAN KEPUTUSAN BOLEH DIJELASKAN')}
        title={t('Explore the energy possibilities', 'Teroka potensi tenaga')}
        description={t(
          'Transparent rules. Visible assumptions. Informed next steps.',
          'Peraturan telus. Andaian jelas. Langkah seterusnya bermaklumat.',
        )}
      />
      <Notice tone="warning">
        {t(
          'Categorical screening only. RE2 system categories are preliminary 2022 research, not measured technical feasibility. Site surveys, environmental approvals and qualified engineering review are required.',
          'Saringan kategori sahaja. Kategori sistem RE2 ialah penyelidikan awal 2022, bukan kebolehlaksanaan teknikal terukur. Tinjauan tapak, kelulusan alam sekitar dan semakan jurutera bertauliah diperlukan.',
        )}
        {c.isDemo ? ' DEMO.' : ''}
      </Notice>
      {c.publishedSystem && <Notice>{t('RE2 published preliminary system category', 'Kategori sistem awal diterbitkan RE2')}: <strong>{c.publishedSystem}</strong>. {t('The categorical screening below interprets this source label; measured solar and hydrology inputs are not supplied.', 'Saringan kategori di bawah mentafsir label sumber ini; input ukuran suria dan hidrologi tidak dibekalkan.')}</Notice>}
      <div className="recommend-banner">
        <Sun size={34} />
        <div>
          <span className="eyebrow">
            {t('PRELIMINARY SOURCE-BASED OPTION', 'PILIHAN AWAL BERASASKAN SUMBER')}
          </span>
          <h2>
            {leading ? localizeLabel(leading.technology, locale) : t('No source-indicated technology yet', 'Belum ada teknologi ditunjukkan sumber')}
          </h2>
          <p>{leading ? categoryLabel(leading.category) : t('Needs site survey', 'Perlu tinjauan tapak')} · {t('2022 source screening, not an engineering design', 'Saringan sumber 2022, bukan reka bentuk kejuruteraan')}</p>
        </div>
      </div>
      <div className="cards-grid three">
        {results.map((r, i) => {
          const Icon = [Sun, BatteryCharging, Waves, Network][i];
          return (
            <section className="panel panel-body recommendation-card" key={r.technology}>
              <Icon size={27} className="green" />
              <h2>{localizeLabel(r.technology, locale)}</h2>
              <div><span className={`badge ${r.category === 'source-indicated' ? 'mint' : r.category === 'possible' ? 'amber' : 'gray'}`}>{categoryLabel(r.category)}</span></div>
              <h3>{t('Why this category', 'Sebab kategori ini')}</h3>
              <ul>
                {r.reasons.map((x) => (
                  <li key={x}>{localizeLabel(x, locale)}</li>
                ))}
              </ul>
              <h3>{t('Missing evidence', 'Bukti belum tersedia')}</h3>
              {r.missing.length ? (
                <ul>
                  {r.missing.map((x) => (
                    <li key={x}>{localizeLabel(x, locale)}</li>
                  ))}
                </ul>
              ) : (
                <p>
                  {t(
                    'Baseline inputs present; survey and engineering checks remain required.',
                    'Input garis dasar tersedia; tinjauan dan semakan kejuruteraan masih diperlukan.',
                  )}
                </p>
              )}
            </section>
          );
        })}
      </div>
      <details className="panel panel-body">
        <summary>
          {t('View screening rules and limitations', 'Lihat peraturan saringan dan batasan')}
        </summary>
        <p>
          {t(
            'RE2-indicated means the published 2022 layer names that technology. Possible means RE2 says “Likely solar” or indicates a hybrid component; solar-battery remains a possible design variant of a solar category. Needs site survey means the source does not support that option. None of these labels measures output, cost or engineering feasibility.',
            'Ditunjukkan RE2 bermaksud lapisan 2022 yang diterbitkan menamakan teknologi tersebut. Berpotensi bermaksud RE2 menyatakan “Likely solar” atau menunjukkan komponen hibrid; suria-bateri kekal varian reka bentuk yang berpotensi. Perlu tinjauan tapak bermaksud sumber tidak menyokong pilihan itu. Tiada label ini mengukur hasil, kos atau kebolehlaksanaan kejuruteraan.',
          )}
        </p>
        <p>
          {t(
            'Budget, battery autonomy, shading, seasonal resources and environmental constraints need engineering analysis; they are not validated by this baseline.',
            'Bajet, autonomi bateri, teduhan, sumber bermusim dan kekangan alam sekitar memerlukan analisis kejuruteraan; ia tidak disahkan oleh garis dasar ini.',
          )}
        </p>
      </details>
      <section className="panel panel-body">
        <h2>
          <Calculator size={22} />{' '}
          {t('Indicative cost & impact calculator', 'Kalkulator kos & impak indikatif')}
        </h2>
        <p className="muted">
          {t(
            'Enter a documented supplier unit cost and a displaced-energy emissions baseline. No default prices or emissions factors are invented.',
            'Masukkan kos unit pembekal berdokumen dan garis dasar pelepasan tenaga diganti. Tiada harga atau faktor pelepasan lalai direka.',
          )}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setError('');
            const f = new FormData(e.currentTarget);
            const input = {
              demand: Number(f.get('demand')),
              sunHours: Number(f.get('sunHours')),
              performance: Number(f.get('performance')),
              costPerKw: Number(f.get('costPerKw')),
              baselineKg: Number(f.get('baselineKg')),
              baselineSource: String(f.get('baselineSource')),
              costSource: String(f.get('costSource')),
            };
            const parsed = estimateSchema.safeParse(input);
            if (!parsed.success) {
              setError(parsed.error.issues[0].message);
              return;
            }
            setResult({ ...estimate(parsed.data), ...parsed.data });
          }}
          className="form-grid"
        >
          {[
            ['demand', t('Daily demand (kWh)', 'Permintaan harian (kWh)'), c.demand ?? ''],
            ['sunHours', t('Peak sun hours/day', 'Jam matahari puncak/hari'), c.solar ?? ''],
            ['performance', t('Performance ratio (0.1–1)', 'Nisbah prestasi (0.1–1)'), 0.75],
            [
              'costPerKw',
              t('Quoted installed cost (MYR/kWp)', 'Kos pemasangan sebut harga (MYR/kWp)'),
              '',
            ],
            [
              'baselineKg',
              t('Displaced baseline (kg CO₂e/kWh)', 'Garis dasar diganti (kg CO₂e/kWh)'),
              '',
            ],
          ].map(([name, label, value]) => (
            <label key={name as string}>
              {label}
              <input
                name={name as string}
                type="number"
                step="any"
                min="0"
                required
                defaultValue={value}
              />
            </label>
          ))}
          <label>
            {t('Cost source / quote reference', 'Sumber kos / rujukan sebut harga')}
            <input name="costSource" required minLength={8} />
          </label>
          <label>
            {t(
              'Baseline source & displacement assumption',
              'Sumber garis dasar & andaian penggantian',
            )}
            <input name="baselineSource" required minLength={8} />
          </label>
          <div className="form-wide">
            <Button type="submit">{t('Calculate scenario', 'Kira senario')}</Button>
          </div>
        </form>
        {result && (
          <div className="calculation-result" role="status">
            <CheckCircle2 />
            <div>
              <h3>
                {t(
                  'Projected scenario, not verified impact',
                  'Senario unjuran, bukan impak disahkan',
                )}
              </h3>
              <p>
                {result.capacityKw.toFixed(1)} kWp · MYR{' '}
                {result.capex.toLocaleString(undefined, { maximumFractionDigits: 0 })} ·{' '}
                {result.annualKwh.toFixed(0)} kWh/year · {result.avoidedTonnes.toFixed(2)} t
                CO₂e/year
              </p>
              <p className="text-sm">
                {t(
                  'PV size = demand ÷ (sun hours × performance). Annual generation = demand × 365. Cost = kWp × quoted cost. Avoided emissions = generation × displaced baseline / 1000. Assumes all generation displaces the baseline; excludes storage, replacement, curtailment and lifecycle emissions. Beneficiaries are not inferred from capacity.',
                  'Saiz PV = permintaan ÷ (jam matahari × prestasi). Penjanaan tahunan = permintaan × 365. Kos = kWp × kos sebut harga. Pelepasan dielak = penjanaan × garis dasar diganti / 1000. Mengandaikan semua penjanaan menggantikan garis dasar; tidak termasuk penyimpanan, penggantian, pembatasan dan pelepasan kitar hayat. Penerima manfaat tidak diandaikan daripada kapasiti.',
                )}
              </p>
              <Button
                variant="outline"
                onClick={() =>
                  downloadCsv('enerreach-scenario.csv', [
                    {
                      community: c.name,
                      ...result,
                      status: 'PROJECTED',
                      demo: c.isDemo,
                      method: 'PV sizing v1; all generation assumed to displace entered baseline',
                    },
                  ])
                }
              >
                {t('Export scenario', 'Eksport senario')}
              </Button>
            </div>
          </div>
        )}
      </section>
      {error && <Notice tone="error">{error}</Notice>}
    </>
  );
}
export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Recommendations />
    </Suspense>
  );
}
