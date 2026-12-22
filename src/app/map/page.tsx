'use client';
import { useEffect, useState } from 'react';
import { useApp } from '@/components/provider';
import { PageHead, SearchInput, CommunityCard, Notice, Empty, Loading } from '@/components/common';
import EnergyMap from '@/components/map-client';
import { Button } from '@/components/ui/button';
import type { Dataset, DistrictRecord } from '@/domain/types';
export default function MapPage() {
  const { t, communities, mode, loading, error } = useApp();
  const [q, setQ] = useState(''),
    [access, setAccess] = useState(''),
    [resource, setResource] = useState(''),
    [visible, setVisible] = useState(40),
    [layer, setLayer] = useState('communities'),
    [official, setOfficial] = useState<{ source: Dataset; data: DistrictRecord[] } | null>(null),
    [dataError, setDataError] = useState('');
  useEffect(() => {
    fetch('/data/amenities.json')
      .then((r) => {
        if (!r.ok) throw new Error('Official snapshot unavailable');
        return r.json();
      })
      .then(setOfficial)
      .catch((e) => setDataError(e.message));
  }, []);
  const filtered = communities.filter(
    (c) =>
      (!access || c.challengeStatus === access || (c.isDemo && c.access === access)) &&
      (!q || `${c.name} ${c.state} ${c.district}`.toLowerCase().includes(q.toLowerCase())) &&
      (!resource || c.publishedSystem?.toLowerCase().includes(resource) || (c.isDemo && (resource === 'solar' ? c.solar !== null : c.water === true))),
  );
  const districts =
    official?.data.filter(
      (c) =>
        c.state === 'Sabah' &&
        `${c.state} ${c.district}`.toLowerCase().includes(q.toLowerCase()),
    ) ?? [];
  return (
    <>
      <PageHead
        eyebrow={t('DISCOVER & UNDERSTAND', 'TEROKA & FAHAMI')}
        title={t('Sabah energy access map', 'Peta akses tenaga Sabah')}
        description={t(
          'Explore published Sabah RE2 village points and their documented evidence.',
          'Teroka titik kampung Sabah RE2 yang diterbitkan serta bukti yang didokumenkan.',
        )}
      />
      <div className="tabs">
        <button
          className={layer === 'communities' ? 'selected' : ''}
          onClick={() => setLayer('communities')}
        >
          {t('Community evidence', 'Bukti komuniti')}
        </button>
        <button
          className={layer === 'official' ? 'selected' : ''}
          onClick={() => setLayer('official')}
        >
          {t('Official district context', 'Konteks daerah rasmi')}
        </button>
      </div>
      <div className="filter-bar">
        <SearchInput
          value={q}
          onChange={setQ}
          placeholder={t(
            'Search district or village…',
            'Cari daerah atau kampung…',
          )}
        />
        {layer === 'communities' && (
          <>
            <label>
              <span className="sr-only">Access / Akses</span>
              <select value={access} onChange={(e) => setAccess(e.target.value)}>
                <option value="">{t('All access levels', 'Semua tahap akses')}</option>
                <option value="documented">{t('RE2 documented challenge', 'Cabaran didokumenkan RE2')}</option>
                <option value="assessment">{t('Further assessment', 'Penilaian lanjut')}</option>
              </select>
            </label>
            <label>
              <span className="sr-only">Resource / Sumber</span>
              <select value={resource} onChange={(e) => setResource(e.target.value)}>
                <option value="">{t('Published system screening', 'Saringan sistem diterbitkan')}</option>
                <option value="solar">{t('Solar considered', 'Suria dipertimbangkan')}</option>
                <option value="hydro">{t('Hydro considered', 'Hidro dipertimbangkan')}</option>
              </select>
            </label>
          </>
        )}
      </div>
      {layer === 'communities' ? (
        <>
          {mode === 'demo' && (
            <Notice tone="warning">
              {t(
                'All village profiles and marker locations in this view are synthetic examples. They do not describe real communities.',
                'Semua profil kampung dan lokasi penanda dalam paparan ini ialah contoh sintetik. Ia tidak menggambarkan komuniti sebenar.',
              )}
            </Notice>
          )}
          {error && <Notice tone="error">{error}</Notice>}
          {mode === 'live' && <Notice>{t('RE2 classifications describe the 2022 research map, not current measured access. Yellow markers are profiles without an exact name/district match to the status layer; some may be alternate village names. The directory counts records, not deduplicated villages.', 'Pengelasan RE2 menerangkan peta penyelidikan 2022, bukan akses terukur semasa. Penanda kuning ialah profil tanpa padanan tepat nama/daerah dengan lapisan status; ada yang mungkin nama varian. Direktori mengira rekod, bukan kampung unik selepas pendua dibuang.')}</Notice>}
          <EnergyMap communities={filtered} />
          <div className="section-heading">
            <h2>{t('Community directory', 'Direktori komuniti')}</h2>
            <span>
              {filtered.length}{' '}
              {t('results • accessible map alternative', 'hasil • alternatif peta boleh diakses')}
            </span>
          </div>
          {loading ? (
            <Loading />
          ) : filtered.length ? (
            <div className="cards-grid">
              {filtered.slice(0, visible).map((c) => (
                <CommunityCard key={c.id} c={c} />
              ))}
            </div>
          ) : (
            <Empty
              title={t('No communities found', 'Tiada komuniti ditemui')}
              description={t(
                'Change the filters or submit a community report. Live profiles appear only after verification.',
                'Ubah penapis atau hantar laporan komuniti. Profil langsung muncul selepas pengesahan.',
              )}
            />
          )}
          {filtered.length > visible && <div className="row"><Button variant="outline" onClick={() => setVisible((n) => n + 40)}>{t('Show more villages', 'Tunjuk lebih banyak kampung')} ({filtered.length - visible})</Button></div>}
        </>
      ) : (
        <>
          <Notice>
            {t(
              'District household survey estimates are regional context, not village measurements. No district-centroid markers are presented as villages.',
              'Anggaran tinjauan isi rumah daerah ialah konteks wilayah, bukan ukuran kampung. Tiada penanda pusat daerah dipaparkan sebagai kampung.',
            )}
          </Notice>
          {dataError ? (
            <Empty
              title={t('Official data unavailable', 'Data rasmi tidak tersedia')}
              description={dataError}
            />
          ) : !official ? (
            <Loading />
          ) : (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>{official.source.name}</h2>
                  <p>
                    {official.source.license} · {t('Retrieved', 'Diperoleh')}{' '}
                    {official.source.retrieved_at.slice(0, 10)} ·{' '}
                    {t('Resolution: district', 'Resolusi: daerah')}
                  </p>
                </div>
                <a className="text-link" href={official.source.source_url}>
                  {t('Source CSV', 'CSV sumber')}
                </a>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>{t('State', 'Negeri')}</th>
                      <th>{t('District', 'Daerah')}</th>
                      <th>{t('Reference year', 'Tahun rujukan')}</th>
                      <th>{t('Household electricity access', 'Akses elektrik isi rumah')}</th>
                      <th>{t('Evidence', 'Bukti')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {districts.map((r) => (
                      <tr key={r.state + r.district}>
                        <td>{r.state}</td>
                        <td>{r.district}</td>
                        <td>{r.date.slice(0, 4)}</td>
                        <td>
                          {r.electricity === null
                            ? t('Unavailable', 'Tidak tersedia')
                            : `${r.electricity}%`}
                        </td>
                        <td>{t('Official survey estimate', 'Anggaran tinjauan rasmi')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!districts.length && (
                <Empty
                  title={t('No matching districts', 'Tiada daerah sepadan')}
                  description={t('Try a different search.', 'Cuba carian lain.')}
                />
              )}
            </section>
          )}
        </>
      )}
    </>
  );
}
