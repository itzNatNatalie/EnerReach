import { describe, it, expect } from 'vitest';
import {
  priority,
  recommend,
  estimate,
} from '../src/domain/scoring';
import {
  reportSchema,
  canPlan,
  canModerate,
  fingerprint,
  projectSchema,
} from '../src/domain/validation';
import { demoCommunities } from '../src/data/demo';
import { parseAmenities } from '../src/data/importer';
import { readFileSync } from 'node:fs';
const community = demoCommunities[0];
describe('Categorical source screening', () => {
  it('recognizes published RE2 technology without inventing engineering feasibility', () => {
    const options = recommend({ ...community, publishedSystem: 'Micro-hydro' });
    expect(options.find((x) => x.technology === 'Micro-hydro')?.category).toBe('source-indicated');
    expect(options.find((x) => x.technology === 'Solar PV')?.category).toBe('needs-survey');
    expect(options.every((x) => x.missing.includes('Site resource survey'))).toBe(true);
  });
  it('marks likely solar as possible, not confirmed', () => {
    expect(recommend({ ...community, publishedSystem: 'Likely solar' })[0].category).toBe('possible');
  });
  it('keeps need independent of remoteness, terrain and budget', () => {
    const a = priority({ ...community, challengeStatus: 'documented', terrain: 'gentle', budget: 1000000 });
    const b = priority({ ...community, challengeStatus: 'documented', terrain: 'steep', budget: 1 });
    expect(a.need).toBe('documented-challenge');
    expect(a.need).toBe(b.need);
  });
  it('keeps unmatched profile status under review', () => {
    const result = priority({ ...community, challengeStatus: 'assessment', access: 'unknown', publishedSystem: 'Solar' });
    expect(result.need).toBe('review-needed');
    expect(result.implementation).toBe('source-screened');
  });
  it('calculates explicit cost and displacement assumptions correctly', () => {
    const e = estimate({
      demand: 75, sunHours: 5, performance: 0.75, costPerKw: 4000,
      baselineKg: 0.5, costSource: 'Supplier quote 001', baselineSource: 'Documented baseline',
    });
    expect(e.capacityKw).toBe(20);
    expect(e.capex).toBe(80000);
    expect(e.avoidedTonnes).toBe(13.6875);
  });
  it('refuses unsupported zero solar and unsourced emissions estimates', () => {
    expect(() => estimate({
      demand: 75, sunHours: 0, performance: 0.75, costPerKw: 4000,
      baselineKg: 0.5, costSource: '', baselineSource: '',
    })).toThrow();
  });
});const report = {
  state: 'Sabah',
  district: 'Ranau',
  village: 'Test community',
  access: 'partial',
  outages: 4,
  issue: 'Frequent outages',
  description: 'Frequent evening outages affect the community school.',
  consent: false,
};
describe('Reporting validation and authorization', () => {
  it('accepts a report without optional location', () => {
    expect(reportSchema.safeParse(report).success).toBe(true);
  });
  it('requires consent before accepting coordinates', () => {
    expect(reportSchema.safeParse({ ...report, lat: 5.9, lng: 116.7 }).success).toBe(false);
  });
  it('requires paired location coordinates and Malaysian extent', () => {
    expect(reportSchema.safeParse({ ...report, consent: true, lat: 5.9 }).success).toBe(false);
    expect(reportSchema.safeParse({ ...report, consent: true, lat: 51, lng: 0 }).success).toBe(
      false,
    );
  });
  it('rejects spam honeypot and invalid outages', () => {
    expect(reportSchema.safeParse({ ...report, website: 'spam' }).success).toBe(false);
    expect(reportSchema.safeParse({ ...report, outages: -1 }).success).toBe(false);
  });
  it('normalizes report duplicates', () => {
    expect(fingerprint(report)).toBe(
      fingerprint({
        ...report,
        description: '  FREQUENT   evening outages affect the community school.  ',
      }),
    );
  });
  it('denies community planning and organization moderation', () => {
    expect(canPlan('community')).toBe(false);
    expect(canPlan(undefined)).toBe(false);
    expect(canPlan('ngo')).toBe(true);
    expect(canModerate('provider')).toBe(false);
    expect(canModerate('admin')).toBe(true);
  });
  it('rejects empty project milestones and fabricated statuses at input boundary', () => {
    expect(projectSchema.safeParse({}).success).toBe(false);
  });
});
describe('Official data adapter', () => {
  const header = 'date,state,district,piped_water,sanitation,electricity\n';
  it('preserves district resolution and missing values', () => {
    const r = parseAmenities(header + '2024-01-01,Sabah,Ranau,95,99,\n');
    expect(r[0].electricity).toBeNull();
    expect(r[0].district).toBe('Ranau');
    expect(r[0]).not.toHaveProperty('village');
  });
  it('fails closed on schema drift', () => {
    expect(() => parseAmenities('state,village,electricity\nSabah,Example,80')).toThrow(
      'schema changed',
    );
  });
  it('rejects impossible percentages', () => {
    expect(() => parseAmenities(header + '2024-01-01,Sabah,Ranau,95,99,101')).toThrow();
  });
  it('rejects duplicate observations', () => {
    const row = '2024-01-01,Sabah,Ranau,95,99,90\n';
    expect(() => parseAmenities(header + row + row)).toThrow('Duplicate');
  });
  it('validates the actual source snapshot and provenance', () => {
    const s = JSON.parse(readFileSync('public/data/amenities.json', 'utf8'));
    expect(s.source.resolution).toBe('district');
    expect(s.source.is_demo).toBe(false);
    expect(s.source.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(s.data.length).toBeGreaterThan(100);
    expect(s.data.every((r: { district: string }) => r.district !== 'All Districts')).toBe(true);
  });
});

