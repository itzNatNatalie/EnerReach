'use client';
import Link from 'next/link';
import {
  Map,
  MessageSquareWarning,
  ChartNoAxesColumnIncreasing,
  FolderHeart,
  Users,
  FileCheck2,
  ArrowUpRight,
  Sun,
  ShieldCheck,
  Compass,
} from 'lucide-react';
import { useApp } from '@/components/provider';
import { PageHead, CommunityCard, Empty, Notice } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Landscape } from '@/components/landscape';
import EnergyMap from '@/components/map-client';
export default function Home() {
  const { t, communities, mode, error } = useApp();
  const top = [...communities].sort((a, b) => a.name.localeCompare(b.name)).slice(0, 3);
  return (
    <>
      <PageHead
        eyebrow={t('CONNECTED BY PURPOSE', 'DIHUBUNGKAN OLEH TUJUAN')}
        title={t('Good energy starts here.', 'Tenaga baik bermula di sini.')}
        description={t(
          'A clearer picture of rural electrification needs across Sabah.',
          'Gambaran lebih jelas tentang keperluan elektrifikasi luar bandar di Sabah.',
        )}
        action={<span className="country-tag">🇲🇾 {t('Sabah focus', 'Fokus Sabah')}</span>}
      />
      {error && <Notice tone="error">{error}</Notice>}
      <section className="hero">
        <div className="hero-copy">
          <span className="hero-eyebrow">
            <span className="status-dot" />
            {t('EVERY COMMUNITY COUNTS', 'SETIAP KOMUNITI BERMAKNA')}
          </span>
          <h2>
            {t('Mapping needs.', 'Memetakan keperluan.')}
            <br />
            <span>{t('Powering communities.', 'Memperkasa komuniti.')}</span>
          </h2>
          <p>
            {t(
              'Discover where reliable, clean energy can make a difference. Turn local knowledge into informed action.',
              'Temui tempat tenaga bersih dan stabil dapat membawa perubahan. Jadikan pengetahuan setempat tindakan bermaklumat.',
            )}
          </p>
          <div className="row">
            <Button asChild>
              <Link href="/map/">
                <Map size={17} />
                {t('Explore energy map', 'Teroka peta tenaga')}
              </Link>
            </Button>
            <Link className="text-link" href="/sources/">
              {t('How it works', 'Cara ia berfungsi')}
            </Link>
          </div>
        </div>
        <div className="hero-art">
          <Landscape />
          <span className="art-label">
            <Sun size={16} />
            {t('A future powered by possibility', 'Masa depan penuh kemungkinan')}
          </span>
        </div>
      </section>
      <div className="section-heading">
        <h2>{t('Your next step', 'Langkah seterusnya')}</h2>
        <span>{t('From insight to action', 'Daripada pemahaman kepada tindakan')}</span>
      </div>
      <div className="quick-grid">
        {[
          [
            Map,
            '/map/',
            'Explore the map',
            'Teroka peta',
            'Discover community needs',
            'Kenali keperluan komuniti',
            'mint',
          ],
          [
            MessageSquareWarning,
            '/report/',
            'Report an issue',
            'Laporkan isu',
            'Make local needs visible',
            'Suarakan keperluan setempat',
            'blue',
          ],
          [
            ChartNoAxesColumnIncreasing,
            '/ranking/',
            'See priority areas',
            'Lihat kawasan keutamaan',
            'Understand what matters most',
            'Fahami keutamaan utama',
            'amber',
          ],
          [
            FolderHeart,
            '/projects/',
            'Connect through projects',
            'Hubungkan melalui projek',
            'Build a path to better energy',
            'Bina laluan tenaga lebih baik',
            'mint',
          ],
        ].map(([Icon, href, title, ms, desc, dms, color]) => {
          const I = Icon as typeof Map;
          return (
            <Link key={href as string} href={href as string} className="quick-card">
              <span className={`quick-icon ${color}`}>
                <I size={23} />
              </span>
              <ArrowUpRight className="quick-arrow" size={18} />
              <h3>{t(title as string, ms as string)}</h3>
              <p>{t(desc as string, dms as string)}</p>
            </Link>
          );
        })}
      </div>
      <div className="section-heading">
        <h2>{t('A community-level perspective', 'Perspektif peringkat komuniti')}</h2>
        <span className="badge gray">
          {mode === 'demo'
            ? t('DEMO SNAPSHOT', 'GAMBARAN DEMO')
            : t('LIVE RECORDS', 'REKOD LANGSUNG')}
        </span>
      </div>
      <div className="stat-grid">
        {[
          [
            Users,
            communities.length,
            'Mapped source records',
            'Rekod sumber dipetakan',
            'Includes unmatched aliases; not a distinct-village count',
            'Termasuk nama varian tidak dipadankan; bukan bilangan kampung unik',
          ],
          [
            FileCheck2,
            communities.filter((c) => c.challengeStatus === 'documented').length,
            'Documented access challenges',
            'Cabaran akses didokumenkan',
            'RE2 classification; current status unverified',
            'Pengelasan RE2; status semasa belum disahkan',
          ],
          [
            FolderHeart,
            communities.filter((c) => c.challengeStatus === 'assessment').length,
            'Profiles to reconcile',
            'Profil perlu diselaraskan',
            'No exact match to status layer; may include name variants',
            'Tiada padanan tepat pada lapisan status; mungkin nama varian',
          ],
        ].map(([Icon, value, en, ms, sub, sms]) => {
          const I = Icon as typeof Users;
          return (
            <div className="stat-card" key={en as string}>
              <div>
                <span>{t(en as string, ms as string)}</span>
                <strong>{value as number}</strong>
                <small>{t(sub as string, sms as string)}</small>
              </div>
              <I size={22} />
            </div>
          );
        })}
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>{t('Sabah, in focus', 'Sabah dalam fokus')}</h2>
              <p>
                {t('Explore the communities behind the map.', 'Kenali komuniti di sebalik peta.')}
              </p>
            </div>
            <Link href="/map/" className="text-link">
              {t('Open map', 'Buka peta')}
              <ArrowUpRight size={15} />
            </Link>
          </div>
          <EnergyMap communities={communities} compact />
          <div className="panel-foot">
            <ShieldCheck size={16} />
            {mode === 'demo'
              ? t(
                  'Illustrative profiles · Approximate locations · Not official measurements',
                  'Profil ilustrasi · Lokasi anggaran · Bukan ukuran rasmi',
                )
              : t(
                  'Only published community observations appear here.',
                  'Hanya pemerhatian komuniti yang diterbitkan dipaparkan di sini.',
                )}
          </div>
        </section>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>{t('Explore village records', 'Teroka rekod kampung')}</h2>
              <p>
                {t(
                  'Browse source records before judging priority.',
                  'Semak rekod sumber sebelum menilai keutamaan.',
                )}
              </p>
            </div>
            <Compass size={20} className="green" />
          </div>
          <div className="community-list">
            {top.length ? (
              top.map((c) => <CommunityCard key={c.id} c={c} />)
            ) : (
              <Empty
                title={t('No assessed communities yet', 'Belum ada komuniti dinilai')}
                description={t(
                  'Verified profiles will appear after review.',
                  'Profil disahkan akan muncul selepas semakan.',
                )}
              />
            )}
          </div>
          <Link href="/ranking/" className="panel-link">
            {t('Explore transparent priority ranking', 'Teroka kedudukan keutamaan telus')}
            <ArrowUpRight size={17} />
          </Link>
        </section>
      </div>
      <section className="trust-strip">
        <div className="trust-icon">
          <ShieldCheck size={24} />
        </div>
        <div>
          <h3>{t('Good decisions need honest data.', 'Keputusan baik memerlukan data jujur.')}</h3>
          <p>
            {t(
              'Sabah RE2 village records and official district statistics remain separate. Published 2022 classifications are not current access measurements.',
              'Rekod kampung Sabah RE2 dan statistik daerah rasmi kekal berasingan. Pengelasan 2022 bukan ukuran akses semasa.',
            )}
          </p>
        </div>
        <Link href="/sources/" className="text-link">
          {t('View data coverage', 'Lihat liputan data')}
        </Link>
      </section>
    </>
  );
}
