-- Fix Supabase advisor ERROR rls_disabled_in_public (weekly "table is publicly accessible" email).
-- Applied to production 2026-12-17.
--
-- Cause: 0002_retention_cron.sql created public.upload_deletion_warnings without enabling RLS,
-- and Supabase's default grants gave anon + authenticated full table privileges, so anyone with
-- the project URL + anon key could read, insert or delete its rows (user_id uuids).
--
-- Access model: server-only. The only writer is public.queue_stale_draft_warnings() (SECURITY
-- DEFINER, run by pg_cron as postgres). Nothing in src/ or the edge function reads it. So: RLS on,
-- zero policies, no table privileges for anon/authenticated (same lock-down as sites, exports...).

alter table public.upload_deletion_warnings enable row level security;
revoke all on public.upload_deletion_warnings from anon, authenticated;

-- Related hole found by the same advisor run (WARN anon/authenticated_security_definer_function_executable):
-- these SECURITY DEFINER functions are callable by anyone via /rest/v1/rpc/<name>. notify_storage_purge
-- (bucket, paths) lets an anonymous caller queue deletion of arbitrary storage paths, and the purge_*
-- functions delete users' uploads early. They are only meant to run from pg_cron (postgres) or from
-- each other, neither of which needs anon/authenticated EXECUTE. 0018 already did this for the newer
-- purge functions; these four were missed. The two grant_* / cash_grant_* trigger functions are
-- only ever fired by their triggers (EXECUTE is checked at CREATE TRIGGER time, not at fire time).
revoke execute on function public.queue_stale_draft_warnings() from public, anon, authenticated;
revoke execute on function public.notify_storage_purge(text, text[]) from public, anon, authenticated;
revoke execute on function public.purge_post_generation_uploads() from public, anon, authenticated;
revoke execute on function public.purge_stale_draft_uploads() from public, anon, authenticated;
revoke execute on function public.cash_grant_annette() from public, anon, authenticated;
revoke execute on function public.grant_pro_priyadolas02() from public, anon, authenticated;
