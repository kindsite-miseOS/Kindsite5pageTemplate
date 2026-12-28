-- Kindsite Standard 5-page template: enquiries, admin access and rate limiting.
--
-- Run once on a FRESH Supabase project. One project per client, London region
-- (eu-west-2), spend cap on. Never share a project between clients.
--
-- Access model
--   anon           no access to any table here
--   authenticated  nothing, unless listed in admin_users; then may read
--                  enquiries and change status and admin_note only
--   service_role   used only by the submit-enquiry Edge Function
--
-- Privileges are revoked and granted explicitly, so the result is the same
-- whichever default privileges the project was created with.

begin;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254),
  phone text check (char_length(phone) <= 30),
  service text check (char_length(service) <= 120),
  message text not null check (char_length(message) between 1 and 4000),
  -- Only filled in when the matching optional form field is switched on.
  town text check (char_length(town) <= 100),
  preferred_time text check (char_length(preferred_time) <= 100),
  -- The acknowledgement record. Set by the Edge Function, never the browser.
  privacy_notice_acknowledged boolean not null
    check (privacy_notice_acknowledged = true),
  privacy_notice_acknowledged_at timestamptz not null,
  privacy_notice_version text not null
    check (char_length(privacy_notice_version) between 1 and 50),
  tickbox_wording text not null
    check (char_length(tickbox_wording) between 1 and 200),
  status text not null default 'new'
    check (status in ('new', 'contacted', 'quoted', 'archived')),
  admin_note text check (char_length(admin_note) <= 1000),
  updated_at timestamptz not null default now()
);

create index enquiries_created_at_idx on public.enquiries (created_at desc);

create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Holds salted SHA-256 hashes only. No plain IP addresses are ever stored.
create table public.enquiry_rate_limits (
  id bigint generated always as identity primary key,
  key_hash text not null check (char_length(key_hash) = 64),
  created_at timestamptz not null default now()
);

create index enquiry_rate_limits_key_idx
  on public.enquiry_rate_limits (key_hash, created_at);
create index enquiry_rate_limits_created_at_idx
  on public.enquiry_rate_limits (created_at);

-- ---------------------------------------------------------------------------
-- Functions
-- ---------------------------------------------------------------------------

-- True when the signed-in user is an admin for this site. Security definer so
-- it can read admin_users; the empty search_path stops object hijacking.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Records one attempt against a hashed key and says whether it is allowed.
-- The advisory lock makes check-then-insert safe when requests arrive together.
create function public.record_enquiry_attempt(
  p_key_hash text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  recent_attempts integer;
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_key_hash, 0)
  );

  -- Housekeeping: hashes are never kept for longer than a day or so.
  delete from public.enquiry_rate_limits
  where created_at < now() - interval '1 day';

  select count(*) into recent_attempts
  from public.enquiry_rate_limits
  where key_hash = p_key_hash
    and created_at > now() - pg_catalog.make_interval(secs => p_window_seconds);

  if recent_attempts >= p_limit then
    return false;
  end if;

  insert into public.enquiry_rate_limits (key_hash) values (p_key_hash);
  return true;
end;
$$;

create trigger enquiries_set_updated_at
before update on public.enquiries
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Table and function privileges
-- ---------------------------------------------------------------------------

revoke all on table public.enquiries from public, anon, authenticated;
revoke all on table public.admin_users from public, anon, authenticated;
revoke all on table public.enquiry_rate_limits from public, anon, authenticated;

revoke all on function public.is_admin() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.record_enquiry_attempt(text, integer, integer)
  from public, anon, authenticated;

-- Column-level UPDATE: even an admin cannot alter what the visitor sent or the
-- four privacy fields. There is no INSERT or DELETE grant for signed-in users.
grant select on table public.enquiries to authenticated;
grant update (status, admin_note) on table public.enquiries to authenticated;
grant select on table public.admin_users to authenticated;
grant execute on function public.is_admin() to authenticated;

grant select, insert, update, delete on table public.enquiries to service_role;
grant select, insert, update, delete on table public.admin_users to service_role;
grant select, insert, update, delete on table public.enquiry_rate_limits to service_role;
grant execute on function public.is_admin() to service_role;
grant execute on function public.record_enquiry_attempt(text, integer, integer)
  to service_role;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.enquiries enable row level security;
alter table public.admin_users enable row level security;
alter table public.enquiry_rate_limits enable row level security;

-- `(select ...)` lets Postgres evaluate the check once per query, not per row.
create policy "Admins can read enquiries"
  on public.enquiries for select to authenticated
  using ((select public.is_admin()));

create policy "Admins can update enquiries"
  on public.enquiries for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Users can read their own admin row"
  on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()));

-- enquiry_rate_limits has no policies on purpose: with RLS on, that means no
-- access for anyone except service_role.

commit;
