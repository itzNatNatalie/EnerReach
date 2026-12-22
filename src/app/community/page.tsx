'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Users, House, Zap, MapPin, Sun, Waves, ClipboardCheck } from 'lucide-react';
import { useApp } from '@/components/provider';
import { PageHead, Notice, Empty, AccessBadge, Loading } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Landscape } from '@/components/landscape';
import { supabase } from '@/lib/supabase';
import { re2ProjectUpdates, re2ProjectSource } from '@/data/re2-projects';
function Detail() {
  const { t, communities, projects, loading } = useApp();
  const id = useSearchParams().get('id');
  const c = communities.find((x) => x.id === id);
  const [history, setHistory] = useState<
    {
      id: string;
      observed_at: string;
      verification_status: string;
      access_percent: number | null;
    }[]
  >([]);
  const [error, setError] = useState('');
  useEffect(() => {
    if (c && !c.isDemo && !c.id.startsWith('re2-') && supabase)
      supabase
        .from('electricity_access_observations')
        .select('id,observed_at,verification_status,access_percent')
        .eq('community_id', c.id)
        .order('observed_at', { ascending: false })
        .then(({ data, error }) => {
          if (error) setError(error.message);
          else setHistory(data ?? []);
        });
  }, [c]);
  if (loading) return <Loading />;
  if (!c)
    return (
      <Empty
        title={t('Community not found', 'Komuniti tidak ditemui')}
        description={t(
          'Choose a community from the map in the current workspace.',
          'Pilih komuniti daripada peta dalam ruang semasa.',
        )}
      >
        <Button asChild>
          <Link href="/map/">{t('Explore map', 'Teroka peta')}</Link>
        </Button>
      </Empty>
    );
  return (
    <>
      <Link className="text-link back" href="/map/">
        ‹ {t('Energy map', 'Peta tenaga')}
      </Link>
      <PageHead
        eyebrow={t('COMMUNITY PROFILE', 'PROFIL KOMUNITI')}
        title={c.name}
        description={`${c.district}, Sabah · Malaysia`}
        action={c.challengeStatus === 'documented' ? <span className="badge red">{t('RE2 access challenge · 2022', 'Cabaran akses RE2 · 2022')}</span> : <AccessBadge access={c.access} />}
      />
      {c.isDemo && (
        <Notice tone="warning">
          {t(
            'DEMO: fictional community, synthetic values and approximate district-area coordinates.',
            'DEMO: komuniti rekaan, nilai sintetik dan koordinat anggaran kawasan daerah.',
          )}
        </Notice>
      )}
      {!c.isDemo && c.id.startsWith('re2-') && <Notice>{t('Published Sabah RE2 research record (2022). Current electricity access, demand and site resources require fresh verification.', 'Rekod penyelidikan Sabah RE2 diterbitkan (2022). Akses elektrik, permintaan dan sumber tapak semasa memerlukan pengesahan baharu.')}</Notice>}
      <div className="detail-grid">
        <section className="panel">
          <div className="detail-art">
            <Landscape />
          </div>
          <div className="panel-body">
            <h2>{t('Understanding the community', 'Memahami komuniti')}</h2>
            <p className="muted">
              {t(
                'Every value retains its evidence status. Unknown values are never replaced with district averages.',
                'Setiap nilai mengekalkan status buktinya. Nilai tidak diketahui tidak diganti dengan purata daerah.',
              )}
            </p>
            <dl className="facts">
              {[
                [House, t('Households', 'Isi rumah'), c.households],
                [Users, t('Population', 'Penduduk'), c.population],
                [
                  Zap,
                  t('Electricity access', 'Akses elektrik'),
                  c.accessPercent === null ? null : `${c.accessPercent}%`,
                ],
                [Zap, t('Outages per month', 'Gangguan sebulan'), c.outages],
                [Sun, t('Demand • kWh/day', 'Permintaan • kWh/hari'), c.demand],
              ].map(([Icon, label, value]) => {
                const I = Icon as typeof House;
                return (
                  <div key={label as string}>
                    <dt>
                      <I size={17} />
                      {label as string}
                    </dt>
                    <dd>
                      {(value as string | number | null) ?? t('Unavailable', 'Tidak tersedia')}
                      <small>
                        {value === null ? t('unavailable', 'tidak tersedia') : c.evidence}
                      </small>
                    </dd>
                  </div>
                );
              })}
            </dl>
            <h3>{t('Community needs', 'Keperluan komuniti')}</h3>
            {c.currentEnergy && <p>{t('Energy sources recorded in RE2 profile', 'Sumber tenaga direkod dalam profil RE2')}: <strong>{c.currentEnergy}</strong></p>}
            {c.transport && <p>{t('Transport recorded', 'Pengangkutan direkod')}: <strong>{c.transport}</strong></p>}
            {c.topography && <p>{t('Topography recorded', 'Topografi direkod')}: <strong>{c.topography}</strong></p>}
            {c.publishedSystem && <p>{t('RE2 preliminary system category', 'Kategori sistem awal RE2')}: <strong>{c.publishedSystem}</strong></p>}
            {c.feasibilityStudy && <p>{t('Included in a published RE2 feasibility-study location layer; this does not confirm implementation.', 'Termasuk dalam lapisan lokasi kajian kebolehlaksanaan RE2; ini tidak mengesahkan pelaksanaan.')}</p>}
            {!c.needs.length && <p className="muted">{t('Specific needs not available.', 'Keperluan khusus tidak tersedia.')}</p>}
            <div className="tag-list">
              {c.needs.map((n) => (
                <span className="badge mint" key={n}>
                  {n}
                </span>
              ))}
            </div>
          </div>
        </section>
        <div className="stack">
          <section className="panel panel-body">
            <span className="icon-tile">
              <Sun />
            </span>
            <h2>{t('Renewable possibilities', 'Potensi tenaga boleh baharu')}</h2>
            <div className="facts">
              <div>
                <span>
                  <Sun size={17} /> {t('Solar resource', 'Sumber suria')}
                </span>
                <strong>{c.solar === null ? '—' : `${c.solar} PSH`}</strong>
              </div>
              <div>
                <span>
                  <Waves size={17} /> {t('Perennial water', 'Air sepanjang tahun')}
                </span>
                <strong>
                  {c.water === null
                    ? '—'
                    : c.water
                      ? t('Reported', 'Dilaporkan')
                      : t('Not reported', 'Tidak dilaporkan')}
                </strong>
              </div>
            </div>
            <p className="muted">
              {t(
                'Compare a transparent baseline using the available inputs. A site survey is required.',
                'Bandingkan garis dasar telus menggunakan input tersedia. Tinjauan tapak diperlukan.',
              )}
            </p>
            <Button asChild className="full">
              <Link href={`/recommendations/?id=${c.id}`}>
                <Sun size={18} />
                {t('Generate AI Energy Recommendation', 'Jana Cadangan Tenaga AI')}
              </Link>
            </Button>
          </section>
          <section className="panel panel-body">
            <h3>
              <ClipboardCheck size={18} /> {t('Evidence & provenance', 'Bukti & asal data')}
            </h3>
            <p>{c.source}</p>
            {c.sources?.map((source) => (
              <div className="source-record" key={source.id}>
                <a className="text-link" href={source.source_url} target="_blank" rel="noreferrer">
                  {source.name}
                </a>
                <p className="text-sm muted">
                  {source.license} · {source.resolution}
                  <br />
                  {t('Published', 'Diterbitkan')}: {source.publication_date ?? '—'}
                  <br />
                  {t('Retrieved', 'Diperoleh')}: {source.retrieved_at.slice(0, 10)}
                  <br />
                  {source.quality}
                </p>
              </div>
            ))}
            <p className="text-sm muted">
              {t('Updated', 'Dikemas kini')}: {c.updatedAt.slice(0, 10)}
              <br />
              {t('Resolution: community', 'Resolusi: komuniti')}
              <br />
              {c.verified
                ? t('Verified observation', 'Pemerhatian disahkan')
                : t('Not independently verified', 'Belum disahkan secara bebas')}
            </p>
            {c.lat !== null && (
              <p className="text-sm">
                <MapPin size={14} /> {c.lat.toFixed(5)}, {c.lng?.toFixed(5)} ·{' '}
                {c.isDemo ? t('illustrative', 'ilustrasi') : t('published point', 'titik diterbitkan')}
              </p>
            )}
          </section>
        </div>
      </div>
      <section className="panel panel-body">
        <h2>{t('Recorded projects', 'Projek direkodkan')}</h2>
        {re2ProjectUpdates.filter((p) => c.name.toLowerCase().includes(p.village.toLowerCase())).map((p) => <p key={p.village}>{t('Sabah RE2 reports a completed', 'Sabah RE2 melaporkan penyiapan')} {p.technology} ({p.year}). <a className="text-link" href={re2ProjectSource} target="_blank" rel="noreferrer">{t('Source', 'Sumber')}</a>. {t('Publisher-reported; not independently audited by EnerReach.', 'Dilaporkan penerbit; belum diaudit secara bebas oleh EnerReach.')}</p>)}
        {projects.filter((p) => p.community_id === c.id && p.approved && !p.is_demo).length ? projects.filter((p) => p.community_id === c.id && p.approved && !p.is_demo).map((p) => <p key={p.id}>{p.title} · {p.status}</p>) : <p className="muted">{t('No independently verified project linked to this village in EnerReach.', 'Tiada projek disahkan secara bebas dipautkan ke kampung ini dalam EnerReach.')}</p>}
      </section>
      <section className="panel panel-body">
        <h2>{t('Public verification history', 'Sejarah pengesahan awam')}</h2>
        {error && <Notice tone="error">{error}</Notice>}
        {history.length ? (
          history.map((h) => (
            <p key={h.id}>
              {h.observed_at} · {h.verification_status} · {h.access_percent ?? '—'}%
            </p>
          ))
        ) : (
          <p className="muted">
            {t(
              'No verified public report history. Private submissions and reporter identities are never displayed here.',
              'Tiada sejarah laporan awam disahkan. Penyerahan peribadi dan identiti pelapor tidak dipaparkan di sini.',
            )}
          </p>
        )}
      </section>
    </>
  );
}
export default function Community() {
  return (
    <Suspense fallback={<Loading />}>
      <Detail />
    </Suspense>
  );
}
