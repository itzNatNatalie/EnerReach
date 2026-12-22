import { describe, it, expect } from 'vitest';
import { createClient } from '@supabase/supabase-js';
const url = process.env.TEST_SUPABASE_URL,
  key = process.env.TEST_SUPABASE_ANON_KEY,
  email = process.env.TEST_MEMBER_EMAIL,
  password = process.env.TEST_MEMBER_PASSWORD;
describe.skipIf(!url || !key || !email || !password)(
  'Deployed RLS integration (dedicated test project)',
  () => {
    it('prevents anonymous private report reads', async () => {
      const db = createClient(url!, key!);
      const { data, error } = await db.from('community_reports').select('*');
      expect(error !== null || data?.length === 0).toBe(true);
    });
    it('prevents member self-elevation and admin RPCs', async () => {
      const db = createClient(url!, key!, { auth: { persistSession: false } });
      const session = await db.auth.signInWithPassword({ email: email!, password: password! });
      expect(session.error).toBeNull();
      const id = session.data.user!.id;
      const attempt = await db.from('profiles').update({ role: 'admin' }).eq('id', id);
      expect(attempt.error).not.toBeNull();
      const role = await db.from('profiles').select('role').eq('id', id).single();
      expect(role.data?.role).toBe('community');
      const review = await db.rpc('review_record', {
        p_kind: 'report',
        p_id: crypto.randomUUID(),
        p_approve: true,
      });
      expect(review.error).not.toBeNull();
      await db.auth.signOut();
    });
  },
);
