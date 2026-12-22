'use client';
import { useEffect, useState } from 'react';
import { Plus, Sun, Waves, MapPin, CheckCircle2, Users, FolderHeart } from 'lucide-react';
import { useApp } from '@/components/provider';
import { PageHead, Notice, Empty } from '@/components/common';
import { Button } from '@/components/ui/button';
import { canPlan, projectSchema } from '@/domain/validation';
import { supabase } from '@/lib/supabase';
import type { Project } from '@/domain/types';
import { re2ProjectUpdates, re2ProjectSource } from '@/data/re2-projects';
type Update = {
  id: string;
  project_id: string;
  proposed_status: string;
  summary: string;
  evidence_url: string;
  approved: boolean;
  created_at: string;
};
export default function Projects() {
  const { t, mode, setMode, projects, user, role, saveDemoProject, refresh } = useApp();
  const [filter, setFilter] = useState('all'),
    [showForm, setShowForm] = useState(false),
    [selected, setSelected] = useState<Project | null>(null),
    [updates, setUpdates] = useState<Update[]>([]),
    [error, setError] = useState(''),
    [status, setStatus] = useState(''),
    [busy, setBusy] = useState(false);
  const allowed = mode === 'demo' || canPlan(role);
  useEffect(() => {
    setUpdates([]);
    if (selected && !selected.is_demo && supabase)
      supabase
        .from('project_updates')
        .select('*')
        .eq('project_id', selected.id)
        .order('created_at', { ascending: false })
        .then(({ data, error }) => {
          if (error) setError(error.message);
          else setUpdates(data ?? []);
        });
  }, [selected]);
  const filtered = projects.filter((p) => filter === 'all' || p.status === filter);
  async function propose(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setStatus('');
    const f = new FormData(e.currentTarget);
    const parsed = projectSchema.safeParse({
      ...Object.fromEntries(f),
      milestones: String(f.get('milestones')).split('\n').filter(Boolean),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setBusy(true);
    try {
      const project: Project = {
        ...parsed.data,
        id: crypto.randomUUID(),
        community_id: null,
        status: 'proposed',
        approved: false,
        is_demo: mode === 'demo',
        verified_beneficiaries: null,
        created_at: new Date().toISOString(),
      };
      if (mode === 'demo') {
        saveDemoProject(project);
        setStatus(
          t(
            'Demo proposal saved locally. No organization has been contacted.',
            'Cadangan demo disimpan setempat. Tiada organisasi dihubungi.',
          ),
        );
      } else {
        if (!user || !supabase || !canPlan(role)) throw new Error('Organization role required');
        const { error } = await supabase.from('projects').insert({ ...project, owner_id: user.id });
        if (error) throw error;
        await refresh();
        setStatus(
          t(
            'Proposal saved. It will become public after administrator approval.',
            'Cadangan disimpan. Ia akan dipaparkan selepas kelulusan pentadbir.',
          ),
        );
      }
      setShowForm(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function updateProject(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const f = new FormData(e.currentTarget),
        summary = String(f.get('summary')),
        evidence_url = String(f.get('evidence_url'));
      if (summary.length < 20 || summary.length > 2000 || !/^https:\/\//.test(evidence_url))
        throw new Error(
          t(
            'Provide a detailed update and an HTTPS evidence link.',
            'Berikan kemas kini terperinci dan pautan bukti HTTPS.',
          ),
        );
      if (!supabase || !user || !selected)
        throw new Error('Live project updates are unavailable in this public edition');
      const { error } = await supabase.from('project_updates').insert({
        project_id: selected.id,
        user_id: user.id,
        summary,
        evidence_url,
        proposed_status: f.get('proposed_status'),
        approved: false,
      });
      if (error) throw error;
      setStatus(
        t(
          'Update submitted for administrator review. Public status is unchanged until approval.',
          'Kemas kini dihantar untuk semakan pentadbir. Status awam kekal sehingga diluluskan.',
        ),
      );
      e.currentTarget?.reset();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHead
        eyebrow={t('CONNECT & COLLABORATE', 'HUBUNG & BEKERJASAMA')}
        title={t('Good energy takes a community.', 'Tenaga baik memerlukan komuniti.')}
        description={t(
          'Turn community needs into thoughtful, accountable projects.',
          'Jadikan keperluan komuniti projek yang teliti dan bertanggungjawab.',
        )}
        action={
          <Button onClick={() => setShowForm(!showForm)}>
            <Plus size={18} />
            {t('Propose a project', 'Cadangkan projek')}
          </Button>
        }
      />
      {mode === 'demo' && (
        <Notice tone="warning">
          {t(
            'All projects here are synthetic scenarios. No partnerships, funding commitments or implementation are claimed.',
            'Semua projek di sini ialah senario sintetik. Tiada perkongsian, komitmen pembiayaan atau pelaksanaan didakwa.',
          )}
        </Notice>
      )}
      {status && <Notice tone="success">{status}</Notice>}
      {error && <Notice tone="error">{error}</Notice>}
      {mode === 'live' && <section className="panel panel-body">
        <h2>{t('Published Sabah RE2 project updates', 'Kemas kini projek Sabah RE2 diterbitkan')}</h2>
        <p className="muted">{t('These completion statements come from the Sabah RE2 publisher. EnerReach has not independently audited operation, beneficiaries or funding. They are separate from approved EnerReach project records and verified impact totals.', 'Pernyataan penyiapan ini berasal daripada penerbit Sabah RE2. EnerReach belum mengaudit operasi, penerima manfaat atau pembiayaan secara bebas. Ia berasingan daripada rekod projek EnerReach yang diluluskan dan jumlah impak disahkan.')}</p>
        <div className="cards-grid">
          {re2ProjectUpdates.map((p) => <article className="panel panel-body" key={p.village}>
            <span className="badge mint">{t('Publisher-reported completion', 'Penyiapan dilaporkan penerbit')} · {p.year}</span>
            <h3>{p.village}</h3>
            <p>{p.district}, Sabah · {p.technology}</p>
            <p>{t(p.detail, p.detailMs)}</p>
            <a className="text-link" href={re2ProjectSource} target="_blank" rel="noreferrer">{t('Read Sabah RE2 update', 'Baca kemas kini Sabah RE2')}</a>
          </article>)}
        </div>
      </section>}
      {showForm && (
        <section className="panel panel-body">
          <h2>{t('A new possibility', 'Kemungkinan baharu')}</h2>
          {!allowed ? (
            <Notice>
              <p>
                {t(
                  'Live projects are read-only. Try a local proposal in demo mode.',
                  'Projek langsung untuk bacaan sahaja. Cuba cadangan setempat dalam mod demo.',
                )}
              </p>
              <Button variant="outline" onClick={() => setMode('demo')}>
                {t('Try demo projects', 'Cuba projek demo')}
              </Button>
            </Notice>
          ) : (
            <form className="form-grid" onSubmit={propose}>
              <label className="form-wide">
                {t('Project title', 'Tajuk projek')}
                <input name="title" required minLength={5} maxLength={120} />
              </label>
              <label>
                {t('State', 'Negeri')}
                <select name="state">
                  <option>Sabah</option>
                </select>
              </label>
              <label>
                {t('District', 'Daerah')}
                <input name="district" required minLength={2} />
              </label>
              <label>
                {t('Technology', 'Teknologi')}
                <select name="technology">
                  <option>Solar PV</option>
                  <option>Micro-hydro</option>
                  <option>Hybrid</option>
                </select>
              </label>
              <label>
                {t('Organization', 'Organisasi')}
                <input name="organization" required minLength={2} />
              </label>
              <label>
                {t('Funding status', 'Status pembiayaan')}
                <select name="funding">
                  <option>Seeking funding</option>
                  <option>Partially funded</option>
                  <option>Fully funded</option>
                </select>
              </label>
              <label>
                {t('Projected beneficiaries (people)', 'Penerima manfaat unjuran (orang)')}
                <input name="beneficiaries" type="number" min="1" max="1000000" required />
              </label>
              <label className="form-wide">
                {t('Milestones • one per line', 'Pencapaian • satu setiap baris')}
                <textarea
                  name="milestones"
                  required
                  rows={4}
                  defaultValue={t(
                    'Community consultation\nSite survey\nEngineering review',
                    'Rundingan komuniti\nTinjauan tapak\nSemakan kejuruteraan',
                  )}
                />
              </label>
              <div className="form-wide">
                <Button disabled={busy}>{t('Submit proposal', 'Hantar cadangan')}</Button>
              </div>
            </form>
          )}
        </section>
      )}
      <div className="tabs">
        {[
          ['all', 'All projects', 'Semua projek'],
          ['proposed', 'Proposed', 'Dicadangkan'],
          ['approved', 'Approved', 'Diluluskan'],
          ['ongoing', 'Ongoing', 'Berjalan'],
          ['completed', 'Completed', 'Selesai'],
        ].map(([v, en, ms]) => (
          <button key={v} className={filter === v ? 'selected' : ''} onClick={() => setFilter(v)}>
            {t(en, ms)}
          </button>
        ))}
      </div>
      <div className="cards-grid">
        {filtered.map((p) => (
          <article className="panel project-card" key={p.id}>
            <div className={`project-art ${p.technology === 'Micro-hydro' ? 'hydro' : ''}`}>
              {p.technology === 'Micro-hydro' ? <Waves size={64} /> : <Sun size={64} />}
              <span className="badge white">
                {p.is_demo
                  ? 'DEMO'
                  : p.approved
                    ? t('Reviewed', 'Disemak')
                    : t('Private • pending review', 'Peribadi • menunggu semakan')}
              </span>
            </div>
            <div className="panel-body">
              <span className="badge mint">{p.status}</span>
              <h2>{p.title}</h2>
              <p className="muted">
                <MapPin size={15} /> {p.district}, {p.state}
              </p>
              <p>{p.organization}</p>
              <div className="row-between project-meta">
                <span>
                  <Users size={16} /> {p.beneficiaries ?? '—'}{' '}
                  {t('projected people', 'orang diunjurkan')}
                </span>
                <span>{p.technology}</span>
              </div>
              <Button variant="outline" className="full" onClick={() => setSelected(p)}>
                {t('View project details', 'Lihat butiran projek')}
              </Button>
            </div>
          </article>
        ))}
      </div>
      {!filtered.length && (
        <Empty
          title={t('A space for new possibilities', 'Ruang kemungkinan baharu')}
          description={t(
            'No projects match this view. Propose a project to begin the review process.',
            'Tiada projek sepadan. Cadangkan projek untuk memulakan proses semakan.',
          )}
        >
          <FolderHeart size={32} />
        </Empty>
      )}
      {selected && (
        <section className="panel panel-body project-detail" aria-label="Selected project">
          <div className="row-between">
            <h2>{selected.title}</h2>
            <Button variant="ghost" onClick={() => setSelected(null)}>
              {t('Close details', 'Tutup butiran')}
            </Button>
          </div>
          <p>
            {selected.organization} · {selected.technology} · {selected.funding}
          </p>
          <h3>{t('Planned milestones', 'Pencapaian dirancang')}</h3>
          <ul className="milestone-list">
            {selected.milestones.map((m) => (
              <li key={m}>
                <CheckCircle2 size={18} />
                {m}
                <span>{t('Not verified complete', 'Belum disahkan selesai')}</span>
              </li>
            ))}
          </ul>
          <p>
            {t('Verified beneficiaries', 'Penerima manfaat disahkan')}:{' '}
            {selected.verified_beneficiaries ?? t('Unavailable', 'Tidak tersedia')}
          </p>
          <h3>{t('Evidence & updates', 'Bukti & kemas kini')}</h3>
          {updates.length ? (
            updates.map((u) => (
              <article className="report-item" key={u.id}>
                <span className="badge gray">
                  {u.approved
                    ? t('Verified update', 'Kemas kini disahkan')
                    : t('Pending review', 'Menunggu semakan')}
                </span>
                <p>{u.summary}</p>
                <a className="text-link" href={u.evidence_url} target="_blank" rel="noreferrer">
                  {t('Supporting evidence', 'Bukti sokongan')}
                </a>
              </article>
            ))
          ) : (
            <p className="muted">
              {t(
                'No verified updates or implementation evidence available.',
                'Tiada kemas kini disahkan atau bukti pelaksanaan tersedia.',
              )}
            </p>
          )}
          {!selected.is_demo && (selected.owner_id === user?.id || role === 'admin') && (
            <form className="stack" onSubmit={updateProject}>
              <h3>{t('Submit progress for review', 'Hantar kemajuan untuk semakan')}</h3>
              <label>
                {t('Proposed status', 'Status dicadangkan')}
                <select name="proposed_status">
                  <option value="approved">Approved</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="completed">Completed</option>
                </select>
              </label>
              <label>
                {t('Progress & milestone evidence', 'Bukti kemajuan & pencapaian')}
                <textarea name="summary" minLength={20} maxLength={2000} required />
              </label>
              <label>
                {t('Supporting evidence URL (HTTPS)', 'URL bukti sokongan (HTTPS)')}
                <input name="evidence_url" type="url" pattern="https://.*" required />
              </label>
              <Button disabled={busy}>{t('Submit update', 'Hantar kemas kini')}</Button>
            </form>
          )}
        </section>
      )}
    </>
  );
}
