'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Database, ShieldCheck } from 'lucide-react';
import { useApp } from '@/components/provider';
import { PageHead, Notice } from '@/components/common';
import type { Dataset, DistrictRecord } from '@/domain/types';
export default function Sources() {
  const { t, communities, mode } = useApp();
  const [snapshot, setSnapshot] = useState<{
      source: Dataset;
      data: DistrictRecord[];
      latestDate: string;
    } | null>(null),
    [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    fetch('/data/amenities.json')
      .then((r) => {
        if (!r.ok) throw new Error('Missing');
        return r.json();
      })
      .then(setSnapshot)
      .catch(() => setUnavailable(true));
  }, []);
  return (
    <>
      <PageHead
        eyebrow={t('BUILT ON TRANSPARENCY', 'DIBINA ATAS KETELUSAN')}
        title={t('Know the story behind the data.', 'Kenali cerita di sebalik data.')}
        description={t(
          'Sources, coverage, uncertainty and methodology, in one place.',
          'Sumber, liputan, ketidakpastian dan metodologi di satu tempat.',
        )}
      />
      <Notice>
        {t(
          'Sabah RE2 research records, DOSM district estimates and synthetic demo records remain separate. RE2 status is from 2022 and may have changed.',
          'Rekod penyelidikan Sabah RE2, anggaran daerah DOSM dan rekod demo sintetik kekal berasingan. Status RE2 ialah dari 2022 dan mungkin telah berubah.',
        )}
      </Notice>
      <section className="panel panel-body">
        <h2>{t('Primary source: Sabah RE2 Roadmap', 'Sumber utama: Peta Hala Tuju Sabah RE2')}</h2>
        <p>{t('The public ArcGIS web map exposes queryable village status, community profile, feasibility-study location and preliminary mini-grid system layers. EnerReach loads these live through a validated server adapter. Published coordinates and names are shown as source records; current conditions are not independently reverified.', 'Peta web ArcGIS awam menyediakan lapisan titik status kampung, profil komuniti, lokasi kajian kebolehlaksanaan dan sistem mini-grid awal yang boleh ditanya. EnerReach memuatkannya melalui penyesuai pelayan yang disahkan. Koordinat dan nama diterbitkan sebagai rekod sumber; keadaan semasa belum disahkan semula secara bebas.')}</p>
        <p>{t('Publication: 2022 (map dated 24 June 2022). Geographic resolution: village points. Availability: public query service. License: no explicit reuse license found in ArcGIS item metadata; records are queried at runtime rather than redistributed as a bundled file.', 'Penerbitan: 2022 (peta bertarikh 24 Jun 2022). Resolusi geografi: titik kampung. Ketersediaan: perkhidmatan pertanyaan awam. Lesen: tiada lesen guna semula yang jelas dalam metadata ArcGIS; rekod ditanya semasa penggunaan dan tidak dibundel semula.')}</p>
        <p>{t('Loaded RE2 and supplementary Sabah records', 'Rekod RE2 dan tambahan Sabah dimuat')}: <strong>{mode === 'live' ? communities.length : t('View live data', 'Lihat data langsung')}</strong></p>
        <ul>
          <li><a className="text-link" href="https://www.sabahre2roadmap.org/energy-demandmap">Sabah RE2 energy demand map</a></li>
          <li><a className="text-link" href="https://services3.arcgis.com/AzDwwYfjOSJLujMR/arcgis/rest/services/Fallow_abandoned_un_electrified_villages/FeatureServer/0">Village status layer</a></li>
          <li><a className="text-link" href="https://services3.arcgis.com/AzDwwYfjOSJLujMR/arcgis/rest/services/Community_profile_villages_(206)_and_potential_mini_grid_system_suitability/FeatureServer/0">Community profiles</a></li>
          <li><a className="text-link" href="https://services3.arcgis.com/AzDwwYfjOSJLujMR/arcgis/rest/services/Feasibility_studies_for_mini_grid_installation-13-02-2022/FeatureServer/0">Feasibility study locations</a></li>
          <li><a className="text-link" href="https://services3.arcgis.com/AzDwwYfjOSJLujMR/arcgis/rest/services/Potential_mini_grid_renewable_energy_systerms/FeatureServer/0">Preliminary mini-grid system categories</a></li>
        </ul>
      </section>
      <section className="panel panel-body">
        <h2>
          <Database size={22} /> {t('Real data coverage', 'Liputan data sebenar')}
        </h2>
        {snapshot ? (
          <>
            <div className="source-stat">
              <strong>{snapshot.data.filter((r) => r.state === 'Sabah').length}</strong>
              <span>
                {t('official district records', 'rekod daerah rasmi')} ·{' '}
                {snapshot.latestDate.slice(0, 4)}
              </span>
            </div>
            <dl className="facts">
              <div>
                <dt>{t('Publisher', 'Penerbit')}</dt>
                <dd>DOSM</dd>
              </div>
              <div>
                <dt>{t('Publication date', 'Tarikh penerbitan')}</dt>
                <dd>{snapshot.source.publication_date}</dd>
              </div>
              <div>
                <dt>{t('Retrieved', 'Diperoleh')}</dt>
                <dd>{snapshot.source.retrieved_at.slice(0, 10)}</dd>
              </div>
              <div>
                <dt>{t('License', 'Lesen')}</dt>
                <dd>{snapshot.source.license}</dd>
              </div>
              <div>
                <dt>{t('Resolution', 'Resolusi')}</dt>
                <dd>
                  {t('State / district • household survey', 'Negeri / daerah • tinjauan isi rumah')}
                </dd>
              </div>
              <div>
                <dt>{t('Data quality', 'Kualiti data')}</dt>
                <dd>
                  {t(
                    'Official survey estimate; sampling limitations',
                    'Anggaran tinjauan rasmi; batasan pensampelan',
                  )}
                </dd>
              </div>
            </dl>
            <p>
              <a
                className="text-link"
                href="https://data.gov.my/data-catalogue/hh_access_amenities"
              >
                DOSM: Access to Basic Amenities by State & District
              </a>
            </p>
            <p>
              <a className="text-link" href={snapshot.source.source_url}>
                {t('Original CSV', 'CSV asal')}
              </a>{' '}
              ·{' '}
              <a className="text-link" href="/data/amenities.json">
                {t('Imported snapshot & provenance', 'Gambaran import & asal data')}
              </a>
            </p>
          </>
        ) : (
          <p>
            {unavailable
              ? t(
                  'Official source unavailable. Run the documented import script; no values have been fabricated.',
                  'Sumber rasmi tidak tersedia. Jalankan skrip import berdokumen; tiada nilai direka.',
                )
              : t('Loading source metadata…', 'Memuatkan metadata sumber…')}
          </p>
        )}
        <p className="muted">
          {t(
            'District access percentages do not establish village-level access. Survey reference years differ from publication and retrieval dates. Six newly gazetted districts appear from 2024; do not interpret absence in earlier years as zero access.',
            'Peratus akses daerah tidak menetapkan akses peringkat kampung. Tahun rujukan tinjauan berbeza daripada tarikh penerbitan dan diperoleh. Enam daerah baharu muncul dari 2024; jangan tafsir ketiadaan tahun terdahulu sebagai akses sifar.',
          )}
        </p>
      </section>
      <div className="cards-grid">
        <section className="panel panel-body">
          <ShieldCheck size={25} className="green" />
          <h2>{t('Community evidence', 'Bukti komuniti')}</h2>
          <p>
            {mode === 'demo'
              ? t(
                  'This workspace contains synthetic scenarios only. Fictional names and approximate coordinates are used for demonstration.',
                  'Ruang ini mengandungi senario sintetik sahaja. Nama rekaan dan koordinat anggaran digunakan untuk demonstrasi.',
                )
              : `${communities.length} ${t('published community records', 'rekod komuniti diterbitkan')}`}
          </p>
          <p>
            {t(
              'Verified does not mean nationally representative. Observed, reported, estimated and unavailable values have distinct labels.',
              'Disahkan tidak bermakna mewakili seluruh negara. Nilai diperhatikan, dilaporkan, dianggarkan dan tidak tersedia mempunyai label berbeza.',
            )}
          </p>
        </section>
        <section className="panel panel-body">
          <h2>{t('Map attribution', 'Atribusi peta')}</h2>
          <p>
            ©{' '}
            <a href="https://www.openstreetmap.org/copyright" className="text-link">
              OpenStreetMap contributors
            </a>{' '}
            · ODbL.
          </p>
          <p>
            {t(
              'Basemap features are geographic context, not electricity access or engineering feasibility evidence. Tiles require an internet connection.',
              'Ciri peta asas ialah konteks geografi, bukan bukti akses elektrik atau kebolehlaksanaan kejuruteraan. Jubin memerlukan sambungan internet.',
            )}
          </p>
        </section>
      </div>
      <section className="panel panel-body">
        <h2>{t('Integration status', 'Status integrasi')}</h2>
        <table>
          <thead>
            <tr>
              <th>{t('Source / service', 'Sumber / perkhidmatan')}</th>
              <th>{t('Status', 'Status')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>DOSM household amenities</td>
              <td>
                {snapshot
                  ? t('Imported official CSV', 'CSV rasmi diimport')
                  : t('Unavailable until import', 'Tidak tersedia sehingga import')}
              </td>
            </tr>
            <tr>
              <td>OpenStreetMap</td>
              <td>{t('Interactive basemap', 'Peta asas interaktif')}</td>
            </tr>
            <tr>
              <td>MyEnergyStats / METMalaysia</td>
              <td>
                {t(
                  'Not connected; no values inferred',
                  'Tidak disambungkan; tiada nilai diandaikan',
                )}
              </td>
            </tr>
            <tr>
              <td>
                {t(
                  'Solar, terrain & hydrology rasters',
                  'Raster suria, bentuk muka bumi & hidrologi',
                )}
              </td>
              <td>
                {t(
                  'Not imported; field evidence required',
                  'Tidak diimport; bukti lapangan diperlukan',
                )}
              </td>
            </tr>
            <tr>
              <td>{t('Optional ML & generative AI', 'ML & AI generatif pilihan')}</td>
              <td>
                {t(
                  'Qualitative source screening and FAQ are active; ML is not connected',
                  'Saringan sumber kualitatif dan FAQ aktif; ML tidak disambungkan',
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </section>
      <section className="panel panel-body">
        <h2>{t('Methodology', 'Metodologi')}</h2>
        <p>
          {t(
            'Need and technology screening use qualitative evidence categories, with no numeric scores. Need reflects the published access classification or a community report. Technology categories reflect the RE2 preliminary system field. Study locations remain separate from engineering feasibility. Cost and impact scenarios require source references and explicit assumptions.',
            'Saringan keperluan dan teknologi menggunakan kategori bukti kualitatif tanpa skor angka. Keperluan berdasarkan klasifikasi akses yang diterbitkan atau laporan komuniti. Kategori teknologi berdasarkan medan sistem awal RE2. Lokasi kajian berasingan daripada kebolehlaksanaan kejuruteraan. Senario kos dan impak memerlukan rujukan sumber dan andaian jelas.',
          )}
        </p>
        <Link className="text-link" href="/ranking/">
          {t('Inspect screening criteria', 'Periksa kriteria saringan')}
        </Link>
      </section>
    </>
  );
}
