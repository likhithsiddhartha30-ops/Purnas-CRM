-- Run after schema.sql, wins.sql and calendar.sql.
-- Trigger functions only need to run as triggers, never through the API.
revoke execute on function public.keep_one_admin() from public, anon, authenticated;
revoke execute on function public.only_team_signups() from public, anon, authenticated;
revoke execute on function public.send_win_alert() from public, anon, authenticated;
revoke execute on function public.send_call_to_calendar() from public, anon, authenticated;
-- Signed-in team members only.
revoke execute on function public.crm_role() from public, anon;
revoke execute on function public.team_members() from public, anon;
grant execute on function public.crm_role() to authenticated;
grant execute on function public.team_members() to authenticated;
-- set_call_event stays callable by Make (anon + secret token) on purpose.
alter function public.usd(numeric) set search_path = public;
