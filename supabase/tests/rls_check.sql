-- Access checks for 0001_standard_template.sql.
--
-- Run after the migration, as the postgres user, in the Supabase SQL editor or
-- with: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_check.sql
-- Everything happens in one transaction that is rolled back, so no data is
-- kept. An exception means a check failed; the final notice means all passed.

begin;

insert into auth.users (id) values
  ('00000000-0000-4000-8000-00000000000a'),
  ('00000000-0000-4000-8000-00000000000b');
insert into public.admin_users (user_id) values ('00000000-0000-4000-8000-00000000000a');

create function pg_temp.expect_denied(statement text, label text) returns void
language plpgsql as $$
begin
  begin
    execute statement;
  exception when insufficient_privilege then
    return;
  end;
  raise exception 'FAILED: % was allowed', label;
end;
$$;

create function pg_temp.expect(condition boolean, label text) returns void
language plpgsql as $$
begin
  if condition is not true then
    raise exception 'FAILED: %', label;
  end if;
end;
$$;

-- service_role (the Edge Function) can save an enquiry -----------------------
set local role service_role;
insert into public.enquiries (
  id, name, email, message, privacy_notice_acknowledged,
  privacy_notice_acknowledged_at, privacy_notice_version, tickbox_wording
) values (
  '00000000-0000-4000-8000-0000000000e1', 'Test Person', 'test@example.co.uk', 'Hello',
  true, now(), 'demo-1', 'I have read our privacy notice.'
);
select pg_temp.expect(public.record_enquiry_attempt(repeat('a', 64), 2, 600), 'first attempt allowed');
select pg_temp.expect(public.record_enquiry_attempt(repeat('a', 64), 2, 600), 'second attempt allowed');
select pg_temp.expect(not public.record_enquiry_attempt(repeat('a', 64), 2, 600), 'third attempt refused');
reset role;

-- An enquiry cannot be stored without the acknowledgement --------------------
do $$
begin
  insert into public.enquiries (
    name, email, message, privacy_notice_acknowledged,
    privacy_notice_acknowledged_at, privacy_notice_version, tickbox_wording
  ) values ('A', 'a@example.co.uk', 'Hi', false, now(), 'demo-1', 'x');
  raise exception 'FAILED: enquiry saved without acknowledgement';
exception when check_violation then null;
end;
$$;

-- anon can do nothing --------------------------------------------------------
set local role anon;
select pg_temp.expect_denied('select * from public.enquiries', 'anon select enquiries');
select pg_temp.expect_denied($q$insert into public.enquiries (name) values ('x')$q$, 'anon insert enquiries');
select pg_temp.expect_denied($q$update public.enquiries set status = 'quoted'$q$, 'anon update enquiries');
select pg_temp.expect_denied('delete from public.enquiries', 'anon delete enquiries');
select pg_temp.expect_denied('select * from public.admin_users', 'anon select admin_users');
select pg_temp.expect_denied('select * from public.enquiry_rate_limits', 'anon select rate limits');
select pg_temp.expect_denied('select public.is_admin()', 'anon call is_admin');
select pg_temp.expect_denied($q$select public.record_enquiry_attempt('x', 1, 1)$q$, 'anon call record_enquiry_attempt');
reset role;

-- A signed-in user who is not an admin sees and changes nothing --------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select pg_temp.expect(not public.is_admin(), 'non-admin is not an admin');
select pg_temp.expect((select count(*) = 0 from public.enquiries), 'non-admin sees no enquiries');
select pg_temp.expect((select count(*) = 0 from public.admin_users), 'non-admin sees no admin rows');
update public.enquiries set status = 'quoted';
select pg_temp.expect_denied(
  $q$insert into public.admin_users (user_id) values ('00000000-0000-4000-8000-00000000000b')$q$,
  'non-admin making themselves an admin');
select pg_temp.expect_denied($q$insert into public.enquiries (name) values ('x')$q$, 'non-admin insert enquiries');
select pg_temp.expect_denied('delete from public.enquiries', 'non-admin delete enquiries');

-- An admin can read, and change status and note only -------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
select pg_temp.expect(public.is_admin(), 'admin is an admin');
select pg_temp.expect((select status = 'new' from public.enquiries where id = '00000000-0000-4000-8000-0000000000e1'), 'non-admin update had no effect');
update public.enquiries set status = 'contacted', admin_note = 'Called back'
  where id = '00000000-0000-4000-8000-0000000000e1';
select pg_temp.expect((select status = 'contacted' and admin_note = 'Called back' from public.enquiries where id = '00000000-0000-4000-8000-0000000000e1'), 'admin can update status and note');
select pg_temp.expect_denied($q$update public.enquiries set message = 'x'$q$, 'admin changing message');
select pg_temp.expect_denied($q$update public.enquiries set email = 'x'$q$, 'admin changing email');
select pg_temp.expect_denied('update public.enquiries set privacy_notice_acknowledged = true', 'admin changing acknowledgement');
select pg_temp.expect_denied('update public.enquiries set privacy_notice_acknowledged_at = now()', 'admin changing acknowledgement time');
select pg_temp.expect_denied($q$update public.enquiries set privacy_notice_version = 'x'$q$, 'admin changing notice version');
select pg_temp.expect_denied($q$update public.enquiries set tickbox_wording = 'x'$q$, 'admin changing tickbox wording');
select pg_temp.expect_denied('update public.enquiries set updated_at = now()', 'admin changing updated_at');
select pg_temp.expect_denied('delete from public.enquiries', 'admin delete enquiries');
select pg_temp.expect_denied($q$insert into public.enquiries (name) values ('x')$q$, 'admin insert enquiries');
select pg_temp.expect_denied('select * from public.enquiry_rate_limits', 'admin select rate limits');
do $$
begin
  update public.enquiries set status = 'deleted';
  raise exception 'FAILED: invalid status accepted';
exception when check_violation then null;
end;
$$;
reset role;

do $$ begin raise notice 'All access checks passed.'; end $$;

rollback;
