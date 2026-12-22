'use client';
import { useEffect, useState } from 'react';
import { MapPin, Save, Send, ShieldCheck, Camera, CloudUpload } from 'lucide-react';
import { useApp } from '@/components/provider';
import { PageHead, Notice, Empty } from '@/components/common';
import { Button } from '@/components/ui/button';
import { reportSchema, fingerprint, type ReportInput } from '@/domain/validation';
const blank = {
  state: 'Sabah',
  district: '',
  village: '',
  access: 'unknown',
  outages: 0,
  issue: 'Frequent outages',
  description: '',
  consent: false,
  lat: null,
  lng: null,
  website: '',
} as ReportInput;
async function cleanPhoto(file: File): Promise<Blob> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024)
    throw new Error('Choose a JPEG, PNG or WebP under 5 MB.');
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = bmp.width * scale;
  canvas.height = bmp.height * scale;
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Could not process photo'))),
      'image/jpeg',
      0.8,
    ),
  );
}
export default function ReportPage() {
  const { t, mode, user, reports, online, saveDemoReport, saveLocalReport } = useApp();
  const [form, setForm] = useState<ReportInput>(blank),
    [ready, setReady] = useState(false),
    [status, setStatus] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [photo, setPhoto] = useState<File | null>(null);
  const draftKey = `enerreach-draft-${mode}-${user?.id ?? 'visitor'}`;
  useEffect(() => {
    setReady(false);
    setError('');
    setStatus('');
    try {
      let saved = localStorage.getItem(draftKey);
      if (!saved && mode === 'live' && user) {
        const visitorKey = 'enerreach-draft-live-visitor';
        saved = localStorage.getItem(visitorKey);
        if (saved) {
          localStorage.setItem(draftKey, saved);
          localStorage.removeItem(visitorKey);
        }
      }
      setForm(saved ? JSON.parse(saved) : blank);
    } catch {
      setForm(blank);
    }
    setReady(true);
  }, [draftKey, mode, user]);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify(form));
    } catch {
      setError(
        t(
          'Device storage is full. Draft could not be saved.',
          'Storan peranti penuh. Draf tidak dapat disimpan.',
        ),
      );
    }
  }, [form, ready, draftKey, t]);
  function update<K extends keyof ReportInput>(key: K, value: ReportInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setStatus('');
  }
  function location() {
    setError('');
    if (!form.consent) {
      setError(t('Please give location consent first.', 'Sila beri persetujuan lokasi dahulu.'));
      return;
    }
    if (!navigator.geolocation) {
      setError(
        t('Location is unavailable on this device.', 'Lokasi tidak tersedia pada peranti ini.'),
      );
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const lat = Math.round(p.coords.latitude * 10) / 10,
          lng = Math.round(p.coords.longitude * 10) / 10;
        if (lat < 3.5 || lat > 7.5 || lng < 115 || lng > 119.5) {
          setError(
            t(
              'Only approximate locations in Sabah are accepted; confirm the district.',
              'Hanya lokasi anggaran di Sabah diterima; sahkan daerah.',
            ),
          );
          return;
        }
        setForm((f) => ({ ...f, lat, lng }));
      },
      () =>
        setError(
          t(
            'Location permission denied or unavailable. You can submit without it.',
            'Kebenaran lokasi ditolak atau tidak tersedia. Anda boleh menghantar tanpanya.',
          ),
        ),
      { maximumAge: 300000, timeout: 10000 },
    );
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setStatus('');
    const valid = reportSchema.safeParse(form);
    if (!valid.success) {
      setError(valid.error.issues[0].message);
      return;
    }
    if (reports.some((r) => fingerprint(r) === fingerprint(valid.data))) {
      setError(
        t(
          'This report already exists. Review your submissions below.',
          'Laporan ini sudah wujud. Semak penyerahan anda di bawah.',
        ),
      );
      return;
    }
    if (mode === 'live' && !online) {
      setStatus(
        t(
          'Offline draft retained. Reconnect and select Submit to synchronize; it has not been sent.',
          'Draf luar talian disimpan. Sambung semula dan pilih Hantar untuk menyegerakkan; ia belum dihantar.',
        ),
      );
      return;
    }
    setBusy(true);
    try {
      const id = crypto.randomUUID();
      const { website: _, ...input } = valid.data;
      void _;
      if (mode === 'demo') {
        saveDemoReport({
          ...input,
          id,
          is_demo: true,
          status: 'pending',
          created_at: new Date().toISOString(),
        });
        setStatus(
          t(
            'Demo report saved on this device. It has not been sent to any organization. Photos are not retained in demo mode.',
            'Laporan demo disimpan pada peranti ini. Ia tidak dihantar kepada mana-mana organisasi. Foto tidak disimpan dalam mod demo.',
          ),
        );
      } else {
        const payload = new FormData();
        payload.set('report', JSON.stringify(input));
        if (photo) payload.set('photo', await cleanPhoto(photo), 'evidence.jpg');
        const response = await fetch('/api/reports', { method: 'POST', body: payload });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Report could not be saved');
        saveLocalReport({ ...input, id: result.id, is_demo: false, status: 'pending', created_at: new Date().toISOString() });
        setStatus(
          t(
            'Report saved privately and awaiting moderation. Your local receipt records the pending status at submission.',
            'Laporan disimpan secara peribadi dan menunggu semakan. Resit setempat merekod status menunggu ketika dihantar.',
          ),
        );
      }
      setForm(blank);
      setPhoto(null);
      localStorage.removeItem(draftKey);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHead
        eyebrow={t('YOUR VOICE MATTERS', 'SUARA ANDA PENTING')}
        title={t('Share your community’s energy needs', 'Kongsi keperluan tenaga komuniti anda')}
        description={t(
          'Local knowledge is the first step toward reliable energy.',
          'Pengetahuan setempat ialah langkah pertama ke arah tenaga stabil.',
        )}
      />
      <div className="detail-grid">
        <section className="panel panel-body">
          <div className="row-between">
            <h2>{t('New community report', 'Laporan komuniti baharu')}</h2>
            <span className="badge mint">
              <Save size={13} />
              {online ? t('Local draft', 'Draf setempat') : t('Offline draft', 'Draf luar talian')}
            </span>
          </div>
          {mode === 'live' && <Notice>{t('Public reports are private and unverified until review. Sabah RE2 records are never overwritten by submissions.', 'Laporan awam adalah peribadi dan belum disahkan sehingga disemak. Rekod Sabah RE2 tidak pernah ditimpa oleh penyerahan.')}</Notice>}
          <form className="form-grid" onSubmit={submit}>
            <label>
              {t('State', 'Negeri')}
              <select
                value={form.state}
                onChange={(e) => update('state', e.target.value as ReportInput['state'])}
              >
                <option>Sabah</option>
              </select>
            </label>
            <label>
              {t('District', 'Daerah')}
              <input
                required
                minLength={2}
                maxLength={100}
                value={form.district}
                onChange={(e) => update('district', e.target.value)}
              />
            </label>
            <label className="form-wide">
              {t('Village / community', 'Kampung / komuniti')}
              <input
                required
                minLength={2}
                maxLength={120}
                value={form.village}
                onChange={(e) => update('village', e.target.value)}
              />
            </label>
            <label>
              {t('Electricity access', 'Akses elektrik')}
              <select
                value={form.access}
                onChange={(e) => update('access', e.target.value as ReportInput['access'])}
              >
                <option value="unknown">{t('Not sure', 'Tidak pasti')}</option>
                <option value="none">{t('No electricity', 'Tiada elektrik')}</option>
                <option value="partial">
                  {t('Partial / intermittent', 'Separa / terputus-putus')}
                </option>
                <option value="reliable">{t('Reliable supply', 'Bekalan stabil')}</option>
              </select>
            </label>
            <label>
              {t('Outages in the past 30 days', 'Gangguan dalam 30 hari lalu')}
              <input
                type="number"
                required
                min="0"
                max="744"
                value={form.outages}
                onChange={(e) => update('outages', Number(e.target.value))}
              />
            </label>
            <label className="form-wide">
              {t('Issue type', 'Jenis isu')}
              <select
                value={form.issue}
                onChange={(e) => update('issue', e.target.value as ReportInput['issue'])}
              >
                {[
                  ['No electricity', 'Tiada elektrik'],
                  ['Frequent outages', 'Gangguan kerap'],
                  ['Unsafe infrastructure', 'Infrastruktur tidak selamat'],
                  ['Other', 'Lain-lain'],
                ].map(([en, ms]) => (
                  <option value={en} key={en}>
                    {t(en, ms)}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-wide">
              {t('Tell us what is happening', 'Beritahu kami apa yang berlaku')}
              <textarea
                required
                minLength={20}
                maxLength={2000}
                rows={5}
                value={form.description}
                placeholder={t(
                  'Describe the issue and its effect on the community. Avoid names, phone numbers or home addresses.',
                  'Huraikan isu dan kesannya kepada komuniti. Elakkan nama, nombor telefon atau alamat rumah.',
                )}
                onChange={(e) => update('description', e.target.value)}
              />
              <small>{form.description.length}/2000</small>
            </label>
            <label className="form-wide upload-label">
              <Camera size={20} />
              {t(
                'Optional photo • JPEG / PNG / WebP, up to 5 MB',
                'Foto pilihan • JPEG / PNG / WebP, sehingga 5 MB',
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
              />
              <small>
                {t(
                  'Do not include faces, house numbers or private documents. Metadata is stripped before upload. Photos require re-selection after closing this page.',
                  'Jangan sertakan wajah, nombor rumah atau dokumen peribadi. Metadata dibuang sebelum muat naik. Foto perlu dipilih semula selepas menutup halaman ini.',
                )}
              </small>
            </label>
            <div className="form-wide">
              <label className="check">
                <input
                  type="checkbox"
                  checked={form.consent}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, consent: e.target.checked, lat: null, lng: null }))
                  }
                />
                {t(
                  'I consent to sharing an approximate location (rounded to 0.1°).',
                  'Saya bersetuju berkongsi lokasi anggaran (dibundarkan kepada 0.1°).',
                )}
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={location}
                disabled={!form.consent}
              >
                <MapPin size={16} />
                {t('Use approximate location', 'Gunakan lokasi anggaran')}
              </Button>
              {form.lat !== null && (
                <span className="text-sm">
                  {' '}
                  {form.lat}, {form.lng}
                </span>
              )}
            </div>
            <label className="honeypot" aria-hidden="true">
              Website
              <input
                tabIndex={-1}
                autoComplete="off"
                value={form.website}
                onChange={(e) => update('website', e.target.value)}
              />
            </label>
            <div className="form-wide row">
              <Button type="submit" disabled={busy}>
                {busy ? <CloudUpload size={17} /> : <Send size={17} />}{' '}
                {busy ? t('Submitting…', 'Menghantar…') : t('Submit report', 'Hantar laporan')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setForm(blank);
                  setPhoto(null);
                  localStorage.removeItem(draftKey);
                  setStatus(t('Draft cleared.', 'Draf dipadam.'));
                }}
              >
                {t('Clear draft', 'Padam draf')}
              </Button>
            </div>
          </form>
          {status && <Notice tone="success">{status}</Notice>}
          {error && <Notice tone="error">{error}</Notice>}
        </section>
        <aside className="stack">
          <section className="panel panel-body">
            <ShieldCheck className="green" size={30} />
            <h2>{t('Your privacy comes first', 'Privasi anda diutamakan')}</h2>
            <p>
              {t(
                'Raw descriptions and evidence photos stay private to administrators. Public profiles contain reviewed community-level observations only.',
                'Huraian asal dan foto bukti kekal peribadi kepada pentadbir. Profil awam mengandungi pemerhatian peringkat komuniti yang disemak sahaja.',
              )}
            </p>
            <p className="muted">
              {t(
                'Reports are moderated before any public data is published. Duplicate and rate checks help keep the information useful.',
                'Laporan disederhanakan sebelum sebarang data awam diterbitkan. Semakan pendua dan kadar membantu memastikan maklumat berguna.',
              )}
            </p>
          </section>
          <section className="panel panel-body">
            <h3>{t('Draft & synchronization', 'Draf & penyegerakan')}</h3>
            <p>
              {t(
                'Draft text is saved automatically on this browser. Submit explicitly when online. A saved local draft is not a submitted report.',
                'Teks draf disimpan secara automatik dalam pelayar ini. Hantar secara jelas apabila dalam talian. Draf setempat bukan laporan yang dihantar.',
              )}
            </p>
          </section>
        </aside>
      </div>
      <section className="panel panel-body">
        <h2>{t('Your submissions', 'Penyerahan anda')}</h2>
        {reports.length ? (
          <div className="stack">
            {reports
              .filter((r) => !user || r.user_id === user.id || r.is_demo)
              .map((r) => (
                <article className="report-item" key={r.id}>
                  <div className="row-between">
                    <h3>{r.village}</h3>
                    <span className="badge amber">{r.status}</span>
                  </div>
                  <p>
                    {r.issue} · {r.district}, {r.state}
                  </p>
                  <p>{r.description}</p>
                  <small>
                    {r.is_demo ? 'DEMO · local device' : 'Private submission · local receipt'} ·{' '}
                    {r.created_at.slice(0, 10)}
                  </small>
                </article>
              ))}
          </div>
        ) : (
          <Empty
            title={t('No submissions yet', 'Belum ada penyerahan')}
            description={t(
              'Submitted reports will appear here with their review status.',
              'Laporan dihantar akan muncul di sini bersama status semakan.',
            )}
          />
        )}
      </section>
    </>
  );
}
