import { NextResponse } from 'next/server';
import { loadSabahCommunities } from '@/data/sabah-re2';
export const revalidate = 86400;
export async function GET() {
  try {
    const communities = await loadSabahCommunities();
    return NextResponse.json({ communities, source: 'Sabah RE2 Roadmap ArcGIS', retrievedAt: new Date().toISOString() });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Data unavailable' }, { status: 503 });
  }
}
