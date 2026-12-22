export type Locale = 'en' | 'ms';
export type Role = 'community' | 'ngo' | 'provider' | 'admin';
export type Mode = 'demo' | 'live';
export type Access = 'none' | 'partial' | 'reliable' | 'unknown';
export type Evidence = 'observed' | 'reported' | 'estimated' | 'unavailable';
export interface Community {
  id: string;
  name: string;
  state: string;
  district: string;
  lat: number | null;
  lng: number | null;
  households: number | null;
  population: number | null;
  access: Access;
  accessPercent: number | null;
  outages: number | null;
  needs: string[];
  demand: number | null;
  solar: number | null;
  water: boolean | null;
  head: number | null;
  flow: number | null;
  terrain: 'gentle' | 'steep' | 'unknown';
  maintenance: boolean | null;
  budget: number | null;
  isDemo: boolean;
  verified: boolean;
  updatedAt: string;
  evidence: Evidence;
  source: string;
  sources?: Dataset[];
  challengeStatus?: 'documented' | 'assessment' | 'unknown';
  publishedSystem?: string | null;
  currentEnergy?: string | null;
  transport?: string | null;
  topography?: string | null;
  feasibilityStudy?: boolean;
  verifiedProject?: boolean;
}
export interface Report {
  id: string;
  user_id?: string;
  state: string;
  district: string;
  village: string;
  access: Access;
  outages: number;
  issue: string;
  description: string;
  consent: boolean;
  lat?: number | null;
  lng?: number | null;
  status: 'pending' | 'verified' | 'rejected';
  created_at: string;
  is_demo: boolean;
  photo_path?: string | null;
}
export interface Project {
  id: string;
  title: string;
  state: string;
  district: string;
  community_id: string | null;
  technology: string;
  organization: string;
  status: 'proposed' | 'approved' | 'ongoing' | 'completed';
  funding: string;
  beneficiaries: number | null;
  verified_beneficiaries: number | null;
  is_demo: boolean;
  created_at: string;
  approved: boolean;
  owner_id?: string;
  milestones: string[];
}
export interface Dataset {
  id: string;
  name: string;
  source_url: string;
  publication_date: string | null;
  retrieved_at: string;
  license: string;
  resolution: string;
  quality: string;
  is_demo: boolean;
}
export interface DistrictRecord {
  state: string;
  district: string;
  date: string;
  electricity: number | null;
}
