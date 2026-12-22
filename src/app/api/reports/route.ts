import { createHash, randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { reportSchema } from '@/domain/validation';

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== request.nextUrl.host)
    return NextResponse.json({ error: 'Cross-origin submission rejected' }, { status: 403 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const salt = process.env.REPORT_IP_SALT;
  if (!url || !key || !salt)
    return NextResponse.json({ error: 'Public reporting is not configured. Your local draft is safe.' }, { status: 503 });
  try {
    const data = await request.formData();
    const parsed = reportSchema.safeParse(JSON.parse(String(data.get('report') ?? '')));
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    const photo = data.get('photo');
    if (photo instanceof File && (photo.size > 5 * 1024 * 1024 || photo.type !== 'image/jpeg'))
      return NextResponse.json({ error: 'Photo must be a JPEG under 5 MB' }, { status: 400 });
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const ipHash = createHash('sha256').update(`${salt}:${ip}`).digest('hex');
    const supabase = createClient(url, key, { auth: { persistSession: false } });
    const id = randomUUID();
    const photoPath = photo instanceof File ? `public/${id}.jpg` : null;
    if (photoPath && photo instanceof File) {
      const uploaded = await supabase.storage.from('report-evidence').upload(photoPath, photo, { contentType: 'image/jpeg', upsert: false });
      if (uploaded.error) throw uploaded.error;
    }
    const { website: _website, ...report } = parsed.data;
    void _website;
    const inserted = await supabase.from('community_reports').insert({
      ...report, id, user_id: null, ip_hash: ipHash, photo_path: photoPath,
      fingerprint: 'replaced-by-trigger', status: 'pending', is_demo: false,
    });
    if (inserted.error) {
      if (photoPath) await supabase.storage.from('report-evidence').remove([photoPath]);
      const message = /duplicate report/i.test(inserted.error.message)
        ? 'A matching report was already submitted recently.'
        : /report limit/i.test(inserted.error.message)
          ? 'Submission limit reached. Please try again in one hour.'
          : 'Report could not be saved. Your local draft is retained.';
      return NextResponse.json({ error: message }, { status: 400 });
    }
    return NextResponse.json({ id, status: 'pending' }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Could not save report. Please retry; your local draft is retained.' }, { status: 500 });
  }
}
