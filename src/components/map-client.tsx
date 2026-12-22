'use client';
import dynamic from 'next/dynamic';
const EnergyMap = dynamic(() => import('./energy-map'), {
  ssr: false,
  loading: () => (
    <div className="map-skeleton" role="status">
      Loading map / Memuatkan peta…
    </div>
  ),
});
export default EnergyMap;
