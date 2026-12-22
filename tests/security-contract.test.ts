// Static guardrails complement, but do not replace, the live RLS integration suite.
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
const sql = readFileSync('supabase/migrations/202612140001_enerreach.sql', 'utf8');
describe('Database authorization contract', () => {
  it('creates community roles regardless of signup metadata', () => {
    expect(sql).toContain("values(new.id,'community'");
    expect(sql).not.toContain("new.raw_user_meta_data->>'role'");
  });
  it('keeps private reports owner/admin scoped', () => {
    expect(sql).toContain(
      'report_read on community_reports for select to authenticated using(user_id=auth.uid() or has_role',
    );
  });
  it('requires admin inside privileged moderation functions', () => {
    for (const name of ['review_record', 'assign_role', 'publish_community']) {
      const body = sql.split(`create function public.${name}`)[1].split('$$;')[0];
      expect(body).toContain("if not has_role(array['admin']) then raise exception");
    }
  });
  it('does not grant public import execution or table updates', () => {
    expect(sql).toContain(
      'grant execute on function import_amenities(jsonb,jsonb) to service_role',
    );
    expect(sql).toContain('from public,anon,authenticated');
    expect(sql).not.toMatch(/grant update .* to authenticated/i);
  });
  it('enforces report rate limiting and serialized duplicate detection', () => {
    expect(sql).toContain('pg_advisory_xact_lock');
    expect(sql).toContain('reports_duplicate on community_reports(user_id,fingerprint)');
  });
  it('uses an invoker view and private evidence bucket', () => {
    expect(sql).toContain('with (security_invoker=true)');
    expect(sql).toContain("'report-evidence','report-evidence',false");
  });
});
