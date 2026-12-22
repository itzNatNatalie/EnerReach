import { describe, expect, it, vi } from 'vitest';
import { loadSabahCommunities } from '../src/data/sabah-re2';

const point = (properties: Record<string, unknown>) => ({
  type: 'Feature', geometry: { type: 'Point', coordinates: [116.7, 5.1] }, properties,
});
describe('Sabah RE2 adapter', () => {
  it('uses published fields without inventing village access, solar or demand', async () => {
    const datasets = [
      [point({ FID: 1, Village_Na: 'Kg. Source', District: 'RANAU', Electrific: 'Un-electrified' })],
      [point({ FID: 7, Village: 'Kg. Source', District: 'Ranau', Households: '42', Total_popu: '190', System: 'Micro-hydro', Water: 'River' }), { type: 'Feature', geometry: null, properties: { Village: ' ', District: ' ' } }],
      [point({ FID: 3, Village: 'Kg. Source', District: 'Ranau', System: 'Micro-hydro' }), { type: 'Feature', geometry: null, properties: { Village: ' ' } }],
      [point({ FID: 1, Village_Na: 'Kg. Source', District: 'Ranau', Electrific: 'Un-electrified', System: 'Solar-hydro hybrid', Topography: 'Hilly' })],
    ];
    const mock = vi.fn().mockImplementation(async () => ({ ok: true, json: async () => ({ type: 'FeatureCollection', features: datasets.shift() }) }));
    vi.stubGlobal('fetch', mock);
    const records = await loadSabahCommunities();
    vi.unstubAllGlobals();
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({ name: 'Kg. Source', district: 'RANAU', households: 42, population: 190, challengeStatus: 'documented', access: 'unknown', accessPercent: null, demand: null, solar: null, water: null, publishedSystem: 'Solar-hydro hybrid', feasibilityStudy: true });
    expect(records[0].sources?.map((s) => s.id)).toContain('re2-potential');
  });
});
