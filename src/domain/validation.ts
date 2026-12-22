import { z } from 'zod';
export const states = [
  'Johor',
  'Kedah',
  'Kelantan',
  'Melaka',
  'Negeri Sembilan',
  'Pahang',
  'Perak',
  'Perlis',
  'Pulau Pinang',
  'Sabah',
  'Sarawak',
  'Selangor',
  'Terengganu',
  'W.P. Kuala Lumpur',
  'W.P. Labuan',
  'W.P. Putrajaya',
] as const;
export const reportSchema = z
  .object({
    state: z.literal('Sabah'),
    district: z.string().trim().min(2).max(100),
    village: z.string().trim().min(2).max(120),
    access: z.enum(['none', 'partial', 'reliable', 'unknown']),
    outages: z.coerce.number().int().min(0).max(744),
    issue: z.enum(['No electricity', 'Frequent outages', 'Unsafe infrastructure', 'Other']),
    description: z.string().trim().min(20).max(2000),
    consent: z.boolean(),
    lat: z.number().min(3.5).max(7.5).nullable().optional(),
    lng: z.number().min(115).max(119.5).nullable().optional(),
    website: z.string().max(0).optional(),
  })
  .refine((v) => v.consent || (!v.lat && !v.lng), 'Location requires explicit consent')
  .refine((v) => (v.lat == null) === (v.lng == null), 'Both coordinates are required');
export type ReportInput = z.infer<typeof reportSchema>;
export const projectSchema = z.object({
  title: z.string().trim().min(5).max(120),
  state: z.literal('Sabah'),
  district: z.string().trim().min(2).max(100),
  technology: z.enum(['Solar PV', 'Micro-hydro', 'Hybrid']),
  organization: z.string().trim().min(2).max(120),
  funding: z.enum(['Seeking funding', 'Partially funded', 'Fully funded']),
  beneficiaries: z.coerce.number().int().min(1).max(1000000),
  milestones: z.array(z.string().trim().min(3).max(300)).min(1).max(10),
});
export const authSchema = z.object({ email: z.email(), password: z.string().min(12).max(128) });
export function canPlan(role: string | undefined) {
  return role === 'admin' || role === 'ngo' || role === 'provider';
}
export function canModerate(role: string | undefined) {
  return role === 'admin';
}
export function fingerprint(v: {
  state: string;
  district: string;
  village: string;
  issue: string;
  description: string;
}) {
  return [v.state, v.district, v.village, v.issue, v.description]
    .map((s) => s.toLocaleLowerCase().trim().replace(/\s+/g, ' '))
    .join('|');
}
