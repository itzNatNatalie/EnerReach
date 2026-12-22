import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { parseAmenities } from '../src/data/importer';
const sourceUrl = 'https://storage.dosm.gov.my/hies/hh_access_amenities.csv';
const local = process.argv.find((x) => x.startsWith('--file='))?.slice(7);
const response = local ? null : await fetch(sourceUrl, { signal: AbortSignal.timeout(30000) });
if (response && !response.ok) throw new Error(`Source unavailable: ${response.status}`);
const csv = local ? await readFile(local, 'utf8') : await response!.text();
const rows = parseAmenities(csv);
const latestDate = rows
  .map((r) => r.date)
  .sort()
  .at(-1)!;
const data = rows.filter((r) => r.date === latestDate && r.district !== 'All Districts');
const source = {
  id: 'dosm-hh-access',
  name: 'DOSM • Household access to basic amenities',
  source_url: sourceUrl,
  catalogue_url: 'https://data.gov.my/data-catalogue/hh_access_amenities',
  publication_date: '2026-09-30',
  retrieved_at: new Date().toISOString(),
  license: 'CC BY 4.0',
  resolution: 'district',
  quality: 'Official survey estimates; not village observations',
  is_demo: false,
  sha256: createHash('sha256').update(csv).digest('hex'),
  schema: ['date', 'state', 'district', 'piped_water', 'sanitation', 'electricity'],
};
await mkdir('public/data', { recursive: true });
await writeFile(
  'public/data/amenities.json',
  JSON.stringify({ source, data, latestDate }, null, 2),
);
if (process.argv.includes('--supabase')) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase URL and server-only import key are required');
  const db = createClient(url, key, { auth: { persistSession: false } });
  const { error } = await db.rpc('import_amenities', { p_source: source, p_rows: data });
  if (error) throw error;
}
console.log(
  `Validated ${rows.length} source rows. Wrote ${data.length} district records for ${latestDate}. SHA256 ${source.sha256}`,
);
