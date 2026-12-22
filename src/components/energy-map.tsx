'use client';
import { useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, ZoomControl } from 'react-leaflet';
import Link from 'next/link';
import 'leaflet/dist/leaflet.css';
import type { Community } from '@/domain/types';
import { useApp } from './provider';
export default function EnergyMap({
  communities,
  compact = false,
}: {
  communities: Community[];
  compact?: boolean;
}) {
  const { t } = useApp();
  const [failed, setFailed] = useState(false);
  return (
    <div className={`map-wrap ${compact ? 'compact' : ''}`}>
      <MapContainer
        bounds={[[4.1, 115.0], [7.3, 119.4]]}
        maxBounds={[
          [3.2, 114.2],
          [8.1, 120.1],
        ]}
        minZoom={6}
        scrollWheelZoom={false}
        zoomControl={false}
        className="leaflet-map"
        aria-label="Sabah community energy map"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          eventHandlers={{ tileerror: () => setFailed(true) }}
        />
        <ZoomControl position="bottomright" />
        {communities
          .filter((c) => c.lat !== null && c.lng !== null)
          .map((c) => (
            <CircleMarker
              key={c.id}
              center={[c.lat!, c.lng!]}
              radius={compact ? 7 : 10}
              pathOptions={{
                color: '#fff',
                weight: 3,
                fillOpacity: 1,
                fillColor:
                  c.challengeStatus === 'documented' || c.access === 'none'
                    ? '#dd775b'
                    : c.challengeStatus === 'assessment' || c.access === 'partial'
                      ? '#e8b64e'
                    : c.verifiedProject
                        ? '#168b67'
                        : '#7b8c96',
              }}
            >
              <Popup>
                <strong>{c.name}</strong>
                <br />
                {c.district}, {c.state}
                <br />
                {c.isDemo ? 'DEMO · ' : ''}
                {c.isDemo ? t('Illustrative location', 'Lokasi ilustrasi') : t('RE2 published village point (2022)', 'Titik kampung diterbitkan RE2 (2022)')}
                <br />
                <Link href={`/community/?id=${c.id}`}>
                  {t('Open community profile', 'Buka profil komuniti')}
                </Link>
              </Popup>
            </CircleMarker>
          ))}
      </MapContainer>
      <div className="map-caption">
        {t('SABAH • RE2 COMMUNITY VIEW', 'SABAH • PAPARAN KOMUNITI RE2')}
      </div>
      {failed && (
        <div className="map-error" role="status">
          {t(
            'Basemap unavailable. Use the community list below.',
            'Peta asas tidak tersedia. Gunakan senarai komuniti di bawah.',
          )}
        </div>
      )}
      <div className="map-legend">
        <span>
          <i className="dot-red" />
          {t('Documented access challenge', 'Cabaran akses didokumenkan')}
        </span>
        <span>
          <i className="dot-amber" />
          {t('Further assessment', 'Penilaian lanjut')}
        </span>
        <span>
          <i className="dot-green" />
          {t('Verified project', 'Projek disahkan')}
        </span>
        <span>
          <i className="dot-gray" />
          {t('Unknown', 'Tiada data')}
        </span>
      </div>
    </div>
  );
}
