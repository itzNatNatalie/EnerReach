'use client';
import { useState } from 'react';
import { z } from 'zod';
import { useApp } from './provider';
import { Notice } from './common';
import { Button } from './ui/button';
import { supabase } from '@/lib/supabase';
const nullable = (min: number, max: number) =>
  z.preprocess((v) => (v === '' ? null : Number(v)), z.number().min(min).max(max).nullable());
const schema = z
  .object({
    community_id: z.uuid(),
    source_name: z.string().min(5),
    source_url: z.url().refine((v) => v.startsWith('https://')),
    license: z.string().min(3),
    assessed_at: z.iso.date(),
    lat: nullable(0, 8),
    lng: nullable(99, 120),
    demand: nullable(0.01, 1e7),
    solar: nullable(0.01, 12),
    head: nullable(0.01, 10000),
    flow: nullable(0.0001, 1e6),
    budget: nullable(0.01, 1e12),
    water: z.enum(['unknown', 'yes', 'no']),
    maintenance: z.enum(['unknown', 'yes', 'no']),
    terrain: z.enum(['unknown', 'gentle', 'steep']),
  })
  .refine((v) => (v.lat === null) === (v.lng === null), 'Provide both coordinates or neither');
export function AssessmentEditor() {
  const { t, communities, refresh } = useApp();
  const [status, setStatus] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  return (
    <section className="panel panel-body">
      <h2>
        {t(
          'Verified resource assessment & map location',
          'Penilaian sumber disahkan & lokasi peta',
        )}
      </h2>
      <p>
        {t(
          'Use field-survey evidence. Blank numeric inputs mean unavailable. Coordinates are rounded to 0.01° and must represent the community, never a private home.',
          'Gunakan bukti tinjauan lapangan. Input angka kosong bermakna tidak tersedia. Koordinat dibundarkan kepada 0.01° dan mesti mewakili komuniti, bukan rumah peribadi.',
        )}
      </p>
      <form
        className="form-grid"
        onSubmit={async (e) => {
          e.preventDefault();
          setError('');
          setStatus('');
          const parsed = schema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
          if (!parsed.success) {
            setError(parsed.error.issues[0].message);
            return;
          }
          setBusy(true);
          try {
            const { error } = await supabase!.rpc('save_assessment', { p_data: parsed.data });
            if (error) throw error;
            setStatus(t('Assessment verified and saved.', 'Penilaian disahkan dan disimpan.'));
            await refresh();
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="form-wide">
          {t('Published community', 'Komuniti diterbitkan')}
          <select name="community_id" required>
            <option value="">{t('Select community', 'Pilih komuniti')}</option>
            {communities.map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        {[
          ['lat', 'Approximate latitude', 'Latitud anggaran'],
          ['lng', 'Approximate longitude', 'Longitud anggaran'],
          ['demand', 'Daily demand (kWh)', 'Permintaan harian (kWh)'],
          ['solar', 'Peak sun hours/day', 'Jam matahari puncak/hari'],
          ['head', 'Measured head (m)', 'Turus diukur (m)'],
          ['flow', 'Dry-season flow (m³/s)', 'Aliran musim kering (m³/s)'],
          ['budget', 'Documented budget (MYR)', 'Bajet berdokumen (MYR)'],
        ].map(([name, en, ms]) => (
          <label key={name}>
            {t(en, ms)}
            <input name={name} type="number" step="any" />
          </label>
        ))}
        {[
          ['water', 'Perennial water', 'Air sepanjang tahun'],
          ['maintenance', 'Maintenance capacity', 'Keupayaan penyelenggaraan'],
        ].map(([name, en, ms]) => (
          <label key={name}>
            {t(en, ms)}
            <select name={name}>
              <option value="unknown">{t('Unknown', 'Tidak diketahui')}</option>
              <option value="yes">{t('Yes', 'Ya')}</option>
              <option value="no">{t('No', 'Tidak')}</option>
            </select>
          </label>
        ))}
        <label>
          {t('Terrain', 'Bentuk muka bumi')}
          <select name="terrain">
            <option value="unknown">Unknown</option>
            <option value="gentle">Gentle</option>
            <option value="steep">Steep</option>
          </select>
        </label>
        <label>
          {t('Survey date', 'Tarikh tinjauan')}
          <input name="assessed_at" type="date" required />
        </label>
        <label>
          {t('Source name', 'Nama sumber')}
          <input name="source_name" minLength={5} required />
        </label>
        <label>
          {t('Public survey source URL', 'URL sumber tinjauan awam')}
          <input name="source_url" type="url" pattern="https://.*" required />
        </label>
        <label>
          {t('License / publication permission', 'Lesen / kebenaran penerbitan')}
          <input name="license" minLength={3} required />
        </label>
        <div className="form-wide">
          <Button disabled={busy || !communities.length}>
            {t('Save verified assessment', 'Simpan penilaian disahkan')}
          </Button>
        </div>
      </form>
      {status && <Notice tone="success">{status}</Notice>}
      {error && <Notice tone="error">{error}</Notice>}
    </section>
  );
}
