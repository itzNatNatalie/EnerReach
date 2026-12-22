import { z } from 'zod';
import type { Community } from './types';

export type ScreeningCategory = 'source-indicated' | 'possible' | 'needs-survey';
export interface TechnologyScreen {
  technology: string;
  category: ScreeningCategory;
  reasons: string[];
  missing: string[];
}

/** Qualitative RE2 source screening. This is not an engineering feasibility score. */
export function recommend(c: Community): TechnologyScreen[] {
  const system = c.publishedSystem?.trim().toLowerCase() ?? '';
  const solar = system === 'solar';
  const likelySolar = system === 'likely solar';
  const hydro = system === 'micro-hydro';
  const hybrid = system === 'solar-hydro hybrid';
  const sourceReason = c.publishedSystem
    ? `Sabah RE2 preliminary system category (2022): ${c.publishedSystem}.`
    : 'No published system category is linked to this record.';
  const common = ['Measured demand', 'Site resource survey', 'Engineering and environmental review'];
  return [
    {
      technology: 'Solar PV',
      category: solar ? 'source-indicated' : likelySolar || hybrid ? 'possible' : 'needs-survey',
      reasons: [sourceReason, 'Solar irradiation and shading were not measured in the imported layer.'],
      missing: [...common, 'Measured solar irradiance'],
    },
    {
      technology: 'Solar-battery mini-grid',
      category: solar || likelySolar ? 'possible' : 'needs-survey',
      reasons: [sourceReason, 'Battery storage is a design option, not a separate RE2 source classification.'],
      missing: [...common, 'Hourly load profile', 'Battery autonomy design'],
    },
    {
      technology: 'Micro-hydro',
      category: hydro ? 'source-indicated' : hybrid ? 'possible' : 'needs-survey',
      reasons: [sourceReason, 'A preliminary hydro category does not establish dry-season flow or environmental feasibility.'],
      missing: [...common, 'Measured head', 'Dry-season river flow'],
    },
    {
      technology: 'Hybrid solar + hydro',
      category: hybrid ? 'source-indicated' : 'needs-survey',
      reasons: [sourceReason, 'Hybrid design requires evidence for both solar and hydro resources.'],
      missing: [...common, 'Measured solar irradiance', 'Measured head', 'Dry-season river flow'],
    },
  ];
}

export interface PriorityScreen {
  need: 'documented-challenge' | 'reported-concern' | 'review-needed';
  implementation: 'source-screened' | 'study-location' | 'needs-survey';
  available: string[];
  missing: string[];
}
/** Categories express evidence status, never a ranking of village worth or technical feasibility. */
export function priority(c: Community): PriorityScreen {
  const need = c.challengeStatus === 'documented'
    ? 'documented-challenge'
    : c.access === 'none' || c.access === 'partial'
      ? 'reported-concern'
      : 'review-needed';
  const implementation = c.feasibilityStudy
    ? 'study-location'
    : c.publishedSystem
      ? 'source-screened'
      : 'needs-survey';
  const available = [
    c.challengeStatus === 'documented' ? 'RE2 access classification (2022)' : null,
    c.households !== null ? 'Household count' : null,
    c.population !== null ? 'Population' : null,
    c.publishedSystem ? 'RE2 preliminary system category' : null,
    c.feasibilityStudy ? 'RE2 feasibility-study location' : null,
  ].filter((x): x is string => x !== null);
  const missing = [
    c.accessPercent === null ? 'Measured current access' : null,
    c.outages === null ? 'Measured reliability' : null,
    c.demand === null ? 'Demand survey' : null,
    c.solar === null ? 'Measured solar irradiance' : null,
    c.head === null || c.flow === null ? 'Measured hydro resource' : null,
  ].filter((x): x is string => x !== null);
  return { need, implementation, available, missing };
}
export const estimateSchema = z.object({
  demand: z.number().positive().max(1e7),
  sunHours: z.number().positive().max(12),
  performance: z.number().min(0.1).max(1),
  costPerKw: z.number().positive().max(1e7),
  baselineKg: z.number().min(0).max(3),
  baselineSource: z.string().min(8),
  costSource: z.string().min(8),
});
export function estimate(input: z.infer<typeof estimateSchema>) {
  const v = estimateSchema.parse(input);
  const capacityKw = v.demand / (v.sunHours * v.performance);
  return {
    capacityKw,
    dailyKwh: capacityKw * v.sunHours * v.performance,
    annualKwh: v.demand * 365,
    capex: capacityKw * v.costPerKw,
    avoidedTonnes: (v.demand * 365 * v.baselineKg) / 1000,
  };
}

