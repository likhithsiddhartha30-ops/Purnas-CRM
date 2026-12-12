-- Purna CRM: tables, team roles and invite-only access. Run first, then wins.sql and calendar.sql.
-- Supabase Dashboard -> SQL Editor -> New query -> paste -> Run. Safe to run again.
--
-- Everyone on the team works in the same leads, deals, calls and campaigns.
-- What each role can see and change is enforced here, by Row Level Security:
--
--   role         reads                                      writes
--   admin        everything                                 everything, plus the team list
--   setter       leads, deals, calls, tasks, campaigns      leads, calls, tasks
--   closer       leads, deals, calls, tasks, campaigns      leads, deals, calls, tasks
--   media_buyer  leads, deals, campaigns                    campaigns
--   client       deals, campaigns, lead names only          nothing

-- ---------- Records (ids are text so the app's short ids work) ----------
create table if not exists public.contacts (
  id          text primary key default gen_random_uuid()::text,
  user_id     uuid references auth.users (id) on delete set null default auth.uid(),
  name        text not null,
  company     text,
  email       text,
  phone       text,
  status      text,
  source      text,
  created     date not null default current_date,
  notes       text,
  inserted_at timestamptz not null default now()
);
create table if not exists public.deals (
  id             text primary key default gen_random_uuid()::text,
  user_id        uuid references auth.users (id) on delete set null default auth.uid(),
  title          text not null,
  contact_id     text references public.contacts (id) on delete set null,
  value          numeric not null default 0,
  paid_upfront   numeric not null default 0,
  payment_method text,
  stage          text,
  close          date,
  inserted_at    timestamptz not null default now()
);
create table if not exists public.calls (
  id            text primary key default gen_random_uuid()::text,
  user_id       uuid references auth.users (id) on delete set null default auth.uid(),
  contact_id    text references public.contacts (id) on delete cascade,
  type          text,
  status        text not null default 'Scheduled',
  date          date,
  time          time,
  duration      integer not null default 30,
  invite_lead   text not null default 'Yes',
  guest_email   text,
  gcal_event_id text,
  notes         text,
  inserted_at   timestamptz not null default now()
);
create table if not exists public.tasks (
  id          text primary key default gen_random_uuid()::text,
  user_id     uuid references auth.users (id) on delete set null default auth.uid(),
  title       text not null,
  contact_id  text references public.contacts (id) on delete set null,
  due         date,
  priority    text not null default 'Normal',
  done        boolean not null default false,
  inserted_at timestamptz not null default now()
);
create table if not exists public.campaigns (
  id          text primary key default gen_random_uuid()::text,
  user_id     uuid references auth.users (id) on delete set null default auth.uid(),
  name        text not null,
  channel     text,
  start       date,
  spend       numeric not null default 0,
  impressions integer not null default 0,
  clicks      integer not null default 0,
  leads       integer not null default 0,
  inserted_at timestamptz not null default now()
);
create table if not exists public.activity (
  id      text primary key default gen_random_uuid()::text,
  user_id uuid references auth.users (id) on delete set null default auth.uid(),
  text    text not null,
  at      timestamptz not null default now()
);

-- Shared settings: pipeline statuses, lead stages, sources, colours, smart views, goal.
create table if not exists public.workspace (
  id            boolean primary key default true check (id),
  stages        text[]  not null default '{}',
  stage_types   jsonb   not null default '{}'::jsonb,
  statuses      text[]  not null default '{}',
  sources       text[]  not null default '{}',
  colors        jsonb   not null default '{}'::jsonb,
  views         jsonb   not null default '[]'::jsonb,
  integrations  jsonb   not null default '{}'::jsonb,
  revenue_goal  numeric not null default 30000,
  updated_at    timestamptz not null default now()
);

create index if not exists contacts_user_idx  on public.contacts  (user_id);
create index if not exists deals_user_idx     on public.deals     (user_id);
create index if not exists deals_contact_idx  on public.deals     (contact_id);
create index if not exists calls_user_idx     on public.calls     (user_id, date);
create index if not exists calls_contact_idx  on public.calls     (contact_id);
create index if not exists tasks_user_idx     on public.tasks     (user_id, due);
create index if not exists tasks_contact_idx  on public.tasks     (contact_id);
create index if not exists campaigns_user_idx on public.campaigns (user_id);
create index if not exists activity_user_idx  on public.activity  (user_id, at desc);

-- ---------- Team list ----------
create table if not exists public.members (
  email    text primary key check (email = lower(email)),
  name     text not null default '',
  role     text not null check (role in ('admin', 'setter', 'closer', 'media_buyer', 'client')),
  added_at timestamptz not null default now()
);
-- The first admin. Change this email to yours before running if it isn't you.
insert into public.members (email, role)
values ('likhithsiddhartha30@gmail.com', 'admin')
on conflict (email) do update set role = 'admin';

create or replace function public.crm_role() returns text
language sql stable security definer set search_path = public
as $$ select role from public.members where email = lower(coalesce(auth.jwt() ->> 'email', '')) $$;
revoke all on function public.crm_role() from public, anon;
grant execute on function public.crm_role() to authenticated;

alter table public.members enable row level security;
drop policy if exists "read own or admin" on public.members;
drop policy if exists "admin manages" on public.members;
create policy "read own or admin" on public.members for select to authenticated
  using (email = lower(auth.jwt() ->> 'email') or public.crm_role() = 'admin');
create policy "admin manages" on public.members for all to authenticated
  using (public.crm_role() = 'admin') with check (public.crm_role() = 'admin');

-- Never leave the CRM without an admin.
create or replace function public.keep_one_admin() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if old.role = 'admin' and (tg_op = 'DELETE' or new.role <> 'admin')
     and (select count(*) from public.members where role = 'admin') <= 1 then
    raise exception 'The CRM needs at least one admin';
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists keep_one_admin on public.members;
create trigger keep_one_admin before update or delete on public.members
  for each row execute function public.keep_one_admin();

-- Team page: everyone on the list, and whether they have set up their account yet.
create or replace function public.team_members()
returns table (email text, name text, role text, added_at timestamptz, joined boolean, last_sign_in timestamptz)
language sql stable security definer set search_path = public
as $$
  select m.email, m.name, m.role, m.added_at,
         coalesce(u.email_confirmed_at is not null, false), u.last_sign_in_at
  from public.members m
  left join auth.users u on lower(u.email) = m.email
  where public.crm_role() = 'admin'
  order by m.added_at
$$;
revoke all on function public.team_members() from public, anon;
grant execute on function public.team_members() to authenticated;

-- ---------- Invite-only sign-up ----------
create or replace function public.only_team_signups() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if not exists (select 1 from public.members where email = lower(new.email)) then
    raise exception 'This email has not been added to the CRM team';
  end if;
  return new;
end $$;
drop trigger if exists only_team_signups on auth.users;
create trigger only_team_signups before insert on auth.users
  for each row execute function public.only_team_signups();

-- Clients see lead names (for pipeline and revenue) but never emails or phone numbers.
create or replace view public.contact_names as
  select id, name, company, status, source, created, inserted_at
  from public.contacts
  where public.crm_role() is not null;
revoke all on public.contact_names from anon;
grant select on public.contact_names to authenticated;

-- ---------- Access rules ----------
do $$
declare t text; readers text[]; writers text[];
begin
  for t, readers, writers in select * from (values
    ('contacts',  array['admin','setter','closer','media_buyer'],          array['admin','setter','closer']),
    ('deals',     array['admin','setter','closer','media_buyer','client'], array['admin','closer']),
    ('calls',     array['admin','setter','closer'],                        array['admin','setter','closer']),
    ('tasks',     array['admin','setter','closer'],                        array['admin','setter','closer']),
    ('campaigns', array['admin','setter','closer','media_buyer','client'], array['admin','media_buyer']),
    ('activity',  array['admin','setter','closer','media_buyer'],          array['admin','setter','closer','media_buyer']),
    ('workspace', array['admin','setter','closer','media_buyer','client'], array['admin'])
  ) as v(t, r, w) loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "team reads" on public.%I', t);
    execute format('drop policy if exists "team adds" on public.%I', t);
    execute format('drop policy if exists "team edits" on public.%I', t);
    execute format('drop policy if exists "team deletes" on public.%I', t);
    execute format('create policy "team reads" on public.%I for select to authenticated using (public.crm_role() = any (%L::text[]))', t, readers);
    execute format('create policy "team adds" on public.%I for insert to authenticated with check (public.crm_role() = any (%L::text[]))', t, writers);
    execute format('create policy "team edits" on public.%I for update to authenticated using (public.crm_role() = any (%L::text[])) with check (public.crm_role() = any (%L::text[]))', t, writers, writers);
    execute format('create policy "team deletes" on public.%I for delete to authenticated using (public.crm_role() = any (%L::text[]))', t, writers);
  end loop;
end $$;
