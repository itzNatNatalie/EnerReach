import Papa from 'papaparse';
import { z } from 'zod';
import type { DistrictRecord } from '@/domain/types';
const nullablePercent = z.preprocess(
  (v) => (v === '' || v === 'NA' || v === 'NaN' || v === null ? null : Number(v)),
  z.number().min(0).max(100).nullable(),
);
const rowSchema = z.object({
  state: z.string().min(2),
  district: z.string().min(1),
  date: z.iso.date(),
  electricity: nullablePercent,
});
export function parseAmenities(csv: string): DistrictRecord[] {
  const parsed = Papa.parse<Record<string, string>>(csv, { header: true, skipEmptyLines: true });
  if (parsed.errors.length) throw new Error(`Invalid CSV: ${parsed.errors[0].message}`);
  const fields = parsed.meta.fields ?? [];
  for (const field of ['date', 'state', 'district', 'piped_water', 'sanitation', 'electricity'])
    if (!fields.includes(field)) throw new Error(`Dataset schema changed: missing ${field}`);
  const rows = parsed.data.map((row) => rowSchema.parse(row));
  if (!rows.length) throw new Error('Dataset is empty');
  const keys = new Set<string>();
  for (const r of rows) {
    const key = [r.state, r.district, r.date].join('|');
    if (keys.has(key)) throw new Error(`Duplicate source row: ${key}`);
    keys.add(key);
  }
  return rows;
}
