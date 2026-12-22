import { z } from 'zod';
import type { Community, Dataset } from '@/domain/types';

const ROOT = 'https://services3.arcgis.com/AzDwwYfjOSJLujMR/arcgis/rest/services';
const layers = {
  status: `${ROOT}/Fallow_abandoned_un_electrified_villages/FeatureServer/0`,
  profiles: `${ROOT}/Community_profile_villages_(206)_and_potential_mini_grid_system_suitability/FeatureServer/0`,
  feasibility: `${ROOT}/Feasibility_studies_for_mini_grid_installation-13-02-2022/FeatureServer/0`,
  potential: `${ROOT}/Potential_mini_grid_renewable_energy_systerms/FeatureServer/0`,
} as const;
const feature = z.object({
  geometry: z.object({ type: z.literal('Point'), coordinates: z.tuple([z.number(), z.number()]) }),
  properties: z.record(z.string(), z.unknown()),
});
const response = z.object({ type: z.literal('FeatureCollection'), features: z.array(z.unknown()) });
type Feature = z.infer<typeof feature>;
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
const num = (v: unknown) => {
  const n = typeof v === 'number' ? v : Number(v);
  return v === null || v === '' || !Number.isFinite(n) || n < 0 ? null : n;
};
const key = (name: string, district: string) => `${name.toLowerCase().replace(/[^a-z0-9]/g, '')}|${district.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
const meta = (id: string, name: string, url: string): Dataset => ({
  id, name, source_url: url, publication_date: '2022-06-24',
  retrieved_at: new Date().toISOString(), license: 'Publicly viewable; reuse license not stated',
  resolution: 'Village point; coordinates published by Sabah RE2',
  quality: '2022 research layer; status may have changed; not independently reverified by EnerReach',
  is_demo: false,
});
export async function queryLayer(url: string): Promise<Feature[]> {
  const target = `${url}/query?where=1%3D1&outFields=*&returnGeometry=true&outSR=4326&f=geojson`;
  const res = await fetch(target, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`RE2 layer unavailable (${res.status})`);
  const data = response.parse(await res.json());
  const valid: Feature[] = [];
  for (const row of data.features) {
    const parsed = feature.safeParse(row);
    if (parsed.success) { valid.push(parsed.data); continue; }
    const placeholder = z.object({ geometry: z.null(), properties: z.record(z.string(), z.unknown()) }).safeParse(row);
    if (placeholder.success && !String(placeholder.data.properties.Village ?? placeholder.data.properties.Village_Na ?? '').trim()) continue;
    throw new Error('RE2 layer schema changed; a nonblank feature is invalid');
  }
  if (!valid.length) throw new Error('RE2 layer returned no valid records');
  return valid;
}
export async function loadSabahCommunities(): Promise<Community[]> {
  const [statuses, profiles, studies, potential] = await Promise.all([
    queryLayer(layers.status), queryLayer(layers.profiles), queryLayer(layers.feasibility), queryLayer(layers.potential),
  ]);
  const profileMap = new Map(profiles.map((f) => [key(str(f.properties.Village) ?? '', str(f.properties.District) ?? ''), f]));
  const studyMap = new Map(studies.map((f) => [key(str(f.properties.Village) ?? '', str(f.properties.District) ?? ''), f]));
  const potentialMap = new Map(potential.filter((f) => str(f.properties.Electrific) === 'Un-electrified').map((f) => [key(str(f.properties.Village_Na) ?? '', str(f.properties.District) ?? ''), f]));
  const used = new Set<string>();
  function make(f: Feature, base: boolean): Community | null {
    const p = f.properties;
    const name = str(base ? p.Village_Na : p.Village);
    const district = str(p.District);
    if (!name || !district) return null;
    const k = key(name, district);
    const profile = base ? profileMap.get(k) : f;
    const study = studyMap.get(k);
    const potentialRecord = potentialMap.get(k);
    used.add(k);
    const pp = profile?.properties;
    const [lng, lat] = f.geometry.coordinates;
    if (lat < 3.5 || lat > 7.5 || lng < 115 || lng > 119.5) return null;
    const status = str(p.Electrific);
    if (base && status !== 'Un-electrified') return null;
    const sources = [meta('re2-status', 'Sabah RE2 unelectrified village status', layers.status)];
    if (profile) sources.push(meta('re2-profile', 'Sabah RE2 community profiles', layers.profiles));
    if (study) sources.push(meta('re2-study', 'Sabah RE2 feasibility study locations', layers.feasibility));
    if (potentialRecord) sources.push(meta('re2-potential', 'Sabah RE2 preliminary mini-grid system categories', layers.potential));
    const topography = str(pp?.Topography) ?? str(potentialRecord?.properties.Topography);
    const currentEnergy = str(pp?.Energy);
    return {
      id: `re2-${base ? 'status' : 'profile'}-${String(p.FID)}`, name, state: 'Sabah', district,
      lat, lng, households: num(pp?.Households) ?? num(study?.properties.Households),
      population: num(pp?.Total_popu), access: 'unknown', accessPercent: null, outages: null,
      needs: [], demand: null, solar: null,
      water: null,
      head: null, flow: null, terrain: /flat|lowland/i.test(topography ?? '') ? 'gentle' : /rugged|hill|slope|steep/i.test(topography ?? '') ? 'steep' : 'unknown',
      maintenance: null, budget: null, isDemo: false, verified: false,
      updatedAt: '2022-06-24', evidence: 'reported', source: 'Sabah RE2 Roadmap ArcGIS (2022)', sources,
      challengeStatus: base ? 'documented' : 'assessment',
      publishedSystem: str(potentialRecord?.properties.System) ?? str(pp?.System) ?? str(study?.properties.System),
      currentEnergy, transport: str(pp?.Transporta) ?? str(study?.properties.Transport),
      topography, feasibilityStudy: Boolean(study),
    };
  }
  const list = statuses.map((f) => make(f, true)).filter((c): c is Community => c !== null);
  for (const f of profiles) {
    const k = key(str(f.properties.Village) ?? '', str(f.properties.District) ?? '');
    if (!used.has(k)) { const c = make(f, false); if (c) list.push(c); }
  }
  return list;
}
