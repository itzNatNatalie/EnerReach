'use client';
import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { z } from 'zod';
import { supabase } from '@/lib/supabase';
import { demoCommunities, demoProjects } from '@/data/demo';
import type { Community, Project, Report, Locale, Mode, Role } from '@/domain/types';
const communityBoundary = z.object({
  id: z.string(),
  name: z.string(),
  state: z.string(),
  district: z.string(),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
  households: z.number().nullable(),
  population: z.number().nullable(),
  access: z.enum(['none', 'partial', 'reliable', 'unknown']),
  accessPercent: z.number().min(0).max(100).nullable(),
  outages: z.number().nullable(),
  needs: z.array(z.string()),
  demand: z.number().nullable(),
  solar: z.number().nullable(),
  water: z.boolean().nullable(),
  head: z.number().nullable(),
  flow: z.number().nullable(),
  terrain: z.enum(['gentle', 'steep', 'unknown']),
  maintenance: z.boolean().nullable(),
  budget: z.number().nullable(),
  isDemo: z.boolean(),
  verified: z.boolean(),
  updatedAt: z.string(),
  evidence: z.enum(['observed', 'reported', 'estimated', 'unavailable']),
  source: z.string(),
  sources: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        source_url: z.url(),
        publication_date: z.string().nullable(),
        retrieved_at: z.string(),
        license: z.string(),
        resolution: z.string(),
        quality: z.string(),
        is_demo: z.boolean(),
      }),
    )
    .optional(),
  challengeStatus: z.enum(['documented', 'assessment', 'unknown']).optional(),
  publishedSystem: z.string().nullable().optional(),
  currentEnergy: z.string().nullable().optional(),
  transport: z.string().nullable().optional(),
  topography: z.string().nullable().optional(),
  feasibilityStudy: z.boolean().optional(),
  verifiedProject: z.boolean().optional(),
});
type AppContext = {
  locale: Locale;
  setLocale: (v: Locale) => void;
  t: (en: string, ms: string) => string;
  mode: Mode;
  setMode: (v: Mode) => void;
  user: User | null;
  role: Role | undefined;
  communities: Community[];
  projects: Project[];
  reports: Report[];
  loading: boolean;
  error: string;
  online: boolean;
  refresh: () => Promise<void>;
  saveDemoReport: (r: Report) => void;
  saveLocalReport: (r: Report) => void;
  saveDemoProject: (p: Project) => void;
};
const Context = createContext<AppContext | null>(null);
export function Provider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('en'),
    [mode, setModeState] = useState<Mode>('live'),
    [communities, setCommunities] = useState<Community[]>([]),
    [projects, setProjects] = useState<Project[]>([]),
    [reports, setReports] = useState<Report[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [online, setOnline] = useState(true),
    [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      setLocaleState(localStorage.getItem('enerreach-locale') === 'ms' ? 'ms' : 'en');
      setModeState(localStorage.getItem('enerreach-mode-sabah') === 'demo' ? 'demo' : 'live');
    } catch {}
    setReady(true);
    setOnline(navigator.onLine);
    const fn = () => setOnline(navigator.onLine);
    window.addEventListener('online', fn);
    window.addEventListener('offline', fn);
    return () => {
      window.removeEventListener('online', fn);
      window.removeEventListener('offline', fn);
    };
  }, []);
  const refresh = useCallback(async () => {
    if (!ready) return;
    setLoading(true);
    setError('');
    try {
      if (mode === 'demo') {
        setCommunities(demoCommunities);
        setProjects([
          ...demoProjects,
          ...JSON.parse(localStorage.getItem('enerreach-demo-projects') || '[]'),
        ]);
        setReports(JSON.parse(localStorage.getItem('enerreach-demo-reports') || '[]'));
      } else {
        setCommunities([]);
        setProjects([]);
        setReports(JSON.parse(localStorage.getItem('enerreach-live-reports') || '[]'));
        const response = await fetch('/api/sabah-communities');
        if (!response.ok) throw new Error('Sabah RE2 data is temporarily unavailable. Please retry or explore the clearly labelled demo.');
        const body = z.object({ communities: z.array(communityBoundary) }).parse(await response.json());
        setCommunities(body.communities);
        if (supabase) {
          const [c, p] = await Promise.all([
            supabase.from('public_communities').select('*'),
            supabase.from('projects').select('*').eq('is_demo', false),
          ]);
          for (const result of [c, p]) if (result.error) throw new Error(result.error.message);
          const supplemental = z.array(communityBoundary).parse(c.data).filter((record) => record.state === 'Sabah');
          setCommunities([...body.communities, ...supplemental]);
          setProjects((p.data ?? []) as Project[]);
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load records');
    } finally {
      setLoading(false);
    }
  }, [mode, ready]);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  function setLocale(v: Locale) {
    setLocaleState(v);
    document.documentElement.lang = v;
    try {
      localStorage.setItem('enerreach-locale', v);
    } catch {}
  }
  function setMode(v: Mode) {
    setModeState(v);
    setCommunities([]);
    setProjects([]);
    setReports([]);
    try {
      localStorage.setItem('enerreach-mode-sabah', v);
    } catch {}
  }
  function saveDemoReport(r: Report) {
    const next = [r, ...reports];
    localStorage.setItem('enerreach-demo-reports', JSON.stringify(next));
    setReports(next);
  }
  function saveLocalReport(r: Report) {
    const next = [r, ...reports];
    localStorage.setItem('enerreach-live-reports', JSON.stringify(next));
    setReports(next);
  }
  function saveDemoProject(p: Project) {
    const next = [...projects, p];
    localStorage.setItem(
      'enerreach-demo-projects',
      JSON.stringify(next.filter((x) => !demoProjects.some((y) => y.id === x.id))),
    );
    setProjects(next);
  }
  return (
    <Context.Provider
      value={{
        locale,
        setLocale,
        t: (en, ms) => (locale === 'en' ? en : ms),
        mode,
        setMode,
        user: null,
        role: undefined,
        communities,
        projects,
        reports,
        loading,
        error,
        online,
        refresh,
        saveDemoReport,
        saveLocalReport,
        saveDemoProject,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useApp() {
  const c = useContext(Context);
  if (!c) throw new Error('Missing Provider');
  return c;
}
