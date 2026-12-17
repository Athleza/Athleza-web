begin;
select plan(99);
select ok((select relrowsecurity from pg_class where oid='public.groups'::regclass), 'groups use RLS');
select ok((select relrowsecurity from pg_class where oid='public.group_members'::regclass), 'memberships use RLS');
select ok((select relrowsecurity from pg_class where oid='public.messages'::regclass), 'messages use RLS');
select ok((select relrowsecurity from pg_class where oid='public.message_reads'::regclass), 'read markers use RLS');
select ok((select relrowsecurity from pg_class where oid='public.user_blocks'::regclass), 'blocks use RLS');
select ok((select relrowsecurity from pg_class where oid='public.reports'::regclass), 'reports use RLS');
select ok((select relrowsecurity from pg_class where oid='public.admin_roles'::regclass), 'admin roles use RLS');
select ok(
  exists (
    select 1
    from pg_constraint
    where conrelid = 'public.user_blocks'::regclass
      and conname = 'user_blocks_not_self'
      and contype = 'c'
  ),
  'self-block prevention exists'
);
select function_privs_are('public', 'get_or_create_direct_conversation', array['uuid'], 'anon', array[]::text[], 'anonymous conversation creation denied');
select function_privs_are('public', 'is_current_user_admin', array[]::text[], 'anon', array[]::text[], 'anonymous admin check denied');
select function_privs_are('public', 'list_eligible_connection_profile_ids', array[]::text[], 'anon', array[]::text[], 'anonymous profile eligibility denied');
select table_privs_are('public', 'admin_roles', 'anon', array[]::text[], 'anonymous admin-role access denied');
select table_privs_are('public', 'moderation_actions', 'anon', array[]::text[], 'anonymous moderation-history access denied');
select table_privs_are('public', 'profiles', 'anon', array[]::text[], 'legacy anonymous profile-table privileges removed');
select table_privs_are('public', 'user_sports', 'anon', array[]::text[], 'legacy anonymous sports-table privileges removed');
select table_privs_are('public', 'user_availability', 'anon', array[]::text[], 'legacy anonymous availability-table privileges removed');
select table_privs_are('public', 'connections', 'anon', array[]::text[], 'legacy anonymous connection-table privileges removed');

select ok(
  exists (
    select 1
    from pg_constraint
    where conrelid = 'public.connections'::regclass
      and conname = 'connections_sender_receiver_not_self'
      and contype = 'c'
      and convalidated
  ),
  'validated self-connection constraint exists'
);

select table_privs_are('public', 'profiles', 'service_role', array['SELECT'], 'service role reads profile moderation context only');
select table_privs_are('public', 'user_sports', 'service_role', array[]::text[], 'service role has no user-sports table privileges');
select table_privs_are('public', 'user_availability', 'service_role', array[]::text[], 'service role has no availability table privileges');
select table_privs_are('public', 'connections', 'service_role', array[]::text[], 'service role has no connection table privileges');
select table_privs_are('public', 'conversations', 'service_role', array[]::text[], 'service role has no conversation table privileges');
select table_privs_are('public', 'conversation_members', 'service_role', array[]::text[], 'service role has no conversation-member table privileges');
select table_privs_are('public', 'message_reads', 'service_role', array[]::text[], 'service role has no message-read table privileges');
select table_privs_are('public', 'groups', 'service_role', array['SELECT','DELETE'], 'service role reads and deletes groups only');
select table_privs_are('public', 'group_members', 'service_role', array[]::text[], 'service role has no group-member table privileges');
select table_privs_are('public', 'group_posts', 'service_role', array['SELECT','DELETE'], 'service role reads and deletes group posts only');
select table_privs_are('public', 'group_post_comments', 'service_role', array['SELECT','DELETE'], 'service role reads and deletes group comments only');
select table_privs_are('public', 'group_post_likes', 'service_role', array[]::text[], 'service role has no group-post-like table privileges');
select table_privs_are('public', 'group_comment_likes', 'service_role', array[]::text[], 'service role has no group-comment-like table privileges');
select table_privs_are('public', 'reports', 'service_role', array[]::text[], 'service role has no report table privileges');
select table_privs_are('public', 'admin_roles', 'service_role', array['INSERT'], 'service role bootstraps administrators only');
select table_privs_are('public', 'user_suspensions', 'service_role', array['SELECT','INSERT','UPDATE','DELETE'], 'service role manages suspension rows');
select table_privs_are('public', 'moderation_actions', 'service_role', array['DELETE'], 'service role only rolls back moderation audit rows');
select table_privs_are('public', 'user_blocks', 'service_role', array[]::text[], 'service role has no block table privileges');
select table_privs_are('public', 'messages', 'service_role', array['SELECT'], 'service role reads message moderation context only');

select ok(
  not exists (
    select 1
    from pg_class relation
    cross join lateral aclexplode(coalesce(relation.relacl, acldefault('r', relation.relowner))) privilege
    where relation.oid = any (array[
      'public.profiles'::regclass,
      'public.user_sports'::regclass,
      'public.user_availability'::regclass,
      'public.connections'::regclass,
      'public.conversations'::regclass,
      'public.conversation_members'::regclass,
      'public.messages'::regclass,
      'public.message_reads'::regclass,
      'public.groups'::regclass,
      'public.group_members'::regclass,
      'public.group_posts'::regclass,
      'public.group_post_comments'::regclass,
      'public.group_post_likes'::regclass,
      'public.group_comment_likes'::regclass,
      'public.reports'::regclass,
      'public.admin_roles'::regclass,
      'public.user_suspensions'::regclass,
      'public.moderation_actions'::regclass,
      'public.user_blocks'::regclass
    ])
      and privilege.grantee = 0
  ),
  'PUBLIC has no privileges on audited application tables'
);

select ok(
  not exists (
    select 1
    from pg_class relation
    cross join lateral aclexplode(coalesce(relation.relacl, acldefault('r', relation.relowner))) privilege
    where relation.oid = any (array[
      'public.profiles'::regclass,
      'public.user_sports'::regclass,
      'public.user_availability'::regclass,
      'public.connections'::regclass,
      'public.conversations'::regclass,
      'public.conversation_members'::regclass,
      'public.messages'::regclass,
      'public.message_reads'::regclass,
      'public.groups'::regclass,
      'public.group_members'::regclass,
      'public.group_posts'::regclass,
      'public.group_post_comments'::regclass,
      'public.group_post_likes'::regclass,
      'public.group_comment_likes'::regclass,
      'public.reports'::regclass,
      'public.admin_roles'::regclass,
      'public.user_suspensions'::regclass,
      'public.moderation_actions'::regclass,
      'public.user_blocks'::regclass
    ])
      and privilege.grantee = (select oid from pg_roles where rolname = 'anon')
  ),
  'platform default ACLs grant anon no effective audited-table privileges'
);

select table_privs_are(
  'public',
  'profiles',
  'authenticated',
  array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'],
  'authenticated profile privileges remain unchanged'
);
select table_privs_are(
  'public',
  'user_sports',
  'authenticated',
  array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'],
  'authenticated sports privileges remain unchanged'
);
select table_privs_are(
  'public',
  'user_availability',
  'authenticated',
  array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'],
  'authenticated availability privileges remain unchanged'
);
select table_privs_are(
  'public',
  'connections',
  'authenticated',
  array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'],
  'authenticated connection privileges remain unchanged'
);
select table_privs_are(
  'public',
  'groups',
  'authenticated',
  array['SELECT','DELETE'],
  'authenticated group privileges remain unchanged'
);

insert into auth.users (id, email, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-000000000001', 'launch-test-a@example.invalid', '{"birth_date":"1990-01-01"}'::jsonb),
  ('00000000-0000-4000-8000-000000000002', 'launch-test-b@example.invalid', '{"birth_date":"1991-02-02"}'::jsonb),
  ('00000000-0000-4000-8000-000000000003', 'launch-test-admin@example.invalid', '{"birth_date":"1989-03-03"}'::jsonb);

select function_privs_are(
  'moderation_private',
  'assert_adult_birth_date',
  array['text'],
  'authenticated',
  array[]::text[],
  'authenticated users cannot call the private DOB validation helper'
);

select throws_ok(
  $$
    insert into auth.users (id, email, raw_user_meta_data)
    values (
      '00000000-0000-4000-8000-000000000010',
      'underage-direct-signup@example.invalid',
      jsonb_build_object('birth_date', ((current_date - interval '17 years')::date)::text)
    );
  $$,
  '22023',
  'You must be at least 18 years old',
  'a direct Auth signup cannot bypass the 18+ requirement'
);

select is_empty(
  $$
    select id
    from auth.users
    where id = '00000000-0000-4000-8000-000000000010'
  $$,
  'the rejected under-18 signup creates no Auth account'
);

select lives_ok(
  $$
    insert into auth.users (id, email, raw_user_meta_data)
    values (
      '00000000-0000-4000-8000-000000000011',
      'exactly-eighteen@example.invalid',
      jsonb_build_object('birth_date', ((current_date - interval '18 years')::date)::text)
    );
  $$,
  'an exactly 18-year-old Auth signup is accepted'
);

select lives_ok(
  $$
    insert into auth.users (id, email, raw_user_meta_data)
    values (
      '00000000-0000-4000-8000-000000000012',
      'over-eighteen@example.invalid',
      jsonb_build_object('birth_date', ((current_date - interval '19 years')::date)::text)
    );
  $$,
  'an over-18 Auth signup is accepted'
);

select throws_ok(
  $$
    insert into auth.users (id, email)
    values ('00000000-0000-4000-8000-000000000013', 'missing-dob@example.invalid');
  $$,
  '22023',
  'A valid date of birth is required',
  'an Auth signup without a birth date is rejected'
);

select throws_ok(
  $$
    insert into auth.users (id, email, raw_user_meta_data)
    values (
      '00000000-0000-4000-8000-000000000014',
      'invalid-dob@example.invalid',
      '{"birth_date":"2008-02-31"}'::jsonb
    );
  $$,
  '22023',
  'A valid date of birth is required',
  'an Auth signup with an invalid birth date is rejected'
);

select throws_ok(
  $$
    set local role authenticated;
    select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000011', true);
    insert into public.profiles (id, display_name, birth_date)
    values (
      '00000000-0000-4000-8000-000000000011',
      'Underage profile bypass',
      (current_date - interval '17 years')::date
    );
  $$,
  '22023',
  'You must be at least 18 years old',
  'an authenticated account cannot create an under-18 profile through direct database access'
);

select throws_ok(
  $$
    set local role authenticated;
    select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000012', true);
    insert into public.profiles (id, display_name, birth_date)
    values ('00000000-0000-4000-8000-000000000012', 'Missing DOB profile', null);
  $$,
  '22023',
  'A valid date of birth is required',
  'a profile without a birth date cannot become usable'
);

select lives_ok(
  $$
    set local role authenticated;
    select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000011', true);
    insert into public.profiles (id, display_name, birth_date)
    values (
      '00000000-0000-4000-8000-000000000011',
      'Exactly 18 profile',
      (current_date - interval '18 years')::date
    );
    reset role;
  $$,
  'an exactly 18-year-old user can create a normal profile'
);

insert into public.profiles (
  id,
  display_name,
  birth_date,
  latitude,
  longitude,
  city_name,
  country_name,
  location_visibility,
  profile_visibility,
  languages,
  looking_for
)
values
  ('00000000-0000-4000-8000-000000000001', 'Launch Test A', '1990-01-01', 43.6047, 1.4442, 'Toulouse', 'France', 'city', 'public', array['French'], array['Sports partner']),
  ('00000000-0000-4000-8000-000000000002', 'Launch Test B', '1991-02-02', 48.8566, 2.3522, 'Paris', 'France', 'hidden', 'public', array['English'], array['Training buddy']),
  ('00000000-0000-4000-8000-000000000003', 'Launch Test Admin', '1989-03-03', 45.7640, 4.8357, 'Lyon', 'France', 'city', 'public', array['French'], array['Coach']);

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);

insert into public.groups (id, name, slug, description, sport, country, owner_id)
values
  ('10000000-0000-4000-8000-000000000001', 'Context Group', 'context-group', 'Disposable moderation context group.', 'Running', 'France', '00000000-0000-4000-8000-000000000001'),
  ('10000000-0000-4000-8000-000000000002', 'Removal Group', 'removal-group', 'Disposable moderation removal group.', 'Running', 'France', '00000000-0000-4000-8000-000000000001'),
  ('10000000-0000-4000-8000-000000000003', 'Account Group', 'account-group', 'Disposable account deletion group.', 'Running', 'France', '00000000-0000-4000-8000-000000000002');

insert into public.group_posts (id, group_id, author_id, content)
values (
  '20000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000001',
  'Disposable moderation context post.'
);

insert into public.group_post_comments (id, post_id, author_id, content)
values (
  '30000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000002',
  'Disposable moderation context comment.'
);

select set_config('request.jwt.claim.sub', '', true);

select throws_ok(
  $$
    set local role authenticated;
    select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
    insert into public.connections (sender_id, receiver_id)
    values ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001');
  $$,
  '23514',
  'new row for relation "connections" violates check constraint "connections_sender_receiver_not_self"',
  'self-connection insertion is rejected by the database constraint'
);

select throws_ok(
  $$
    set local role authenticated;
    select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
    insert into public.connections (sender_id, receiver_id)
    values ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001');
  $$,
  '42501',
  'Caller ownership required',
  'normal user cannot spoof another connection sender'
);

select lives_ok(
  $$
    set local role service_role;
    insert into public.admin_roles (user_id, granted_by)
    values ('00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000003');
    reset role;
  $$,
  'service role can bootstrap an administrator'
);

select lives_ok(
  $$
    set local role service_role;
    select id, display_name from public.profiles where id = '00000000-0000-4000-8000-000000000001';
    select id, name from public.groups where id = '10000000-0000-4000-8000-000000000001';
    select id, content from public.group_posts where id = '20000000-0000-4000-8000-000000000001';
    select id, content from public.group_post_comments where id = '30000000-0000-4000-8000-000000000001';
    select id, content from public.messages where false;
    reset role;
  $$,
  'service role can read only the moderation target context used by the API'
);

select lives_ok(
  $$
    set local role service_role;
    insert into public.user_suspensions (user_id, reason, suspended_by)
    values ('00000000-0000-4000-8000-000000000002', 'Disposable suspension', '00000000-0000-4000-8000-000000000003');
    update public.user_suspensions set reason = 'Disposable updated suspension'
    where user_id = '00000000-0000-4000-8000-000000000002';
    delete from public.user_suspensions
    where user_id = '00000000-0000-4000-8000-000000000002';
    reset role;
  $$,
  'service role can insert, update, and delete suspension records'
);

select lives_ok(
  $$
    set local role service_role;
    delete from public.group_post_comments
    where id = '30000000-0000-4000-8000-000000000001';
    reset role;
  $$,
  'service role can remove reported group content'
);

select lives_ok(
  $$
    set local role service_role;
    delete from public.groups
    where id = '10000000-0000-4000-8000-000000000003';
    reset role;
  $$,
  'service role can delete an owned group during account deletion'
);

select throws_ok(
  $$
    set local role service_role;
    select * from public.connections;
  $$,
  '42501',
  'permission denied for table connections',
  'service role cannot read unrelated connection data'
);

select lives_ok(
  $$
    set local role authenticated;
    select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
    select birth_date, latitude, longitude
    from public.profiles
    where id = '00000000-0000-4000-8000-000000000001';
    reset role;
  $$,
  'a user can read their own required private profile data'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);

select is_empty(
  $$
    select birth_date
    from public.profiles
    where id = '00000000-0000-4000-8000-000000000001'
  $$,
  'a different authenticated user cannot directly select another user''s birth date'
);

select is_empty(
  $$
    select latitude
    from public.profiles
    where id = '00000000-0000-4000-8000-000000000001'
  $$,
  'a different authenticated user cannot directly select another user''s latitude'
);

select is_empty(
  $$
    select longitude
    from public.profiles
    where id = '00000000-0000-4000-8000-000000000001'
  $$,
  'a different authenticated user cannot directly select another user''s longitude'
);

select ok(
  exists (
    select 1
    from public.public_profiles
    where id = '00000000-0000-4000-8000-000000000001'
      and display_name = 'Launch Test A'
      and age is not null
      and city_name = 'Toulouse'
      and country_name = 'France'
  ),
  'the safe public profile projection includes allowed public UI fields'
);

select ok(
  not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'public_profiles'
      and column_name in ('birth_date', 'latitude', 'longitude')
  ),
  'the safe public profile projection has no birth date or precise coordinate columns'
);

select ok(
  exists (
    select 1
    from public.public_profiles
    where id = '00000000-0000-4000-8000-000000000002'
      and city_name is null
      and country_name is null
  ),
  'hidden location remains hidden in the public projection'
);

select ok(
  exists (
    select 1
    from public.list_eligible_connection_profile_ids()
    where id = '00000000-0000-4000-8000-000000000001'
  ),
  'discover eligibility still returns an allowed public profile'
);

insert into public.user_blocks (blocker_id, blocked_id)
values (
  '00000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000001'
);

select is_empty(
  $$
    select id
    from public.public_profiles
    where id = '00000000-0000-4000-8000-000000000001'
  $$,
  'blocking prevents public profile projection access'
);

select is_empty(
  $$
    select id
    from public.list_eligible_connection_profile_ids()
    where id = '00000000-0000-4000-8000-000000000001'
  $$,
  'blocking prevents discovery eligibility access'
);

select is_empty(
  $$
    select user_id
    from public.user_sports
    where user_id = '00000000-0000-4000-8000-000000000001'
  $$,
  'blocking prevents direct public sports discovery'
);

reset role;
select set_config('request.jwt.claim.sub', '', true);

select table_privs_are('public', 'public_profiles', 'anon', array[]::text[], 'anonymous users receive no safe-profile view privilege');
select table_privs_are('public', 'public_profiles', 'authenticated', array['SELECT'], 'authenticated users receive only safe-profile view selection');
select throws_ok(
  $$
    set local role anon;
    select id from public.public_profiles;
  $$,
  '42501',
  'permission denied for view public_profiles',
  'anonymous users cannot select the public-profile view'
);

select function_privs_are(
  'public',
  'is_current_user_suspended',
  array[]::text[],
  'anon',
  array[]::text[],
  'anonymous users cannot inspect suspension status'
);

select ok(
  not exists (
    select 1
    from unnest(array[
      'profiles', 'user_sports', 'user_availability', 'connections',
      'conversations', 'conversation_members', 'messages', 'message_reads',
      'groups', 'group_members', 'group_posts', 'group_post_comments',
      'group_post_likes', 'group_comment_likes', 'user_blocks', 'reports'
    ]) as expected(table_name)
    left join pg_trigger as trigger
      on trigger.tgrelid = format('public.%I', expected.table_name)::regclass
      and trigger.tgname = 'suspension_write_' || expected.table_name
      and trigger.tgenabled = 'O'
      and (trigger.tgtype & 28) = 28
    where trigger.oid is null
  ),
  'every authenticated application write table has an insert, update, and delete suspension guard'
);

-- Seed writes are run as the migration owner, not as an authenticated user.
-- They create paths that an existing session could otherwise use after suspension.
delete from public.user_blocks
where blocker_id = '00000000-0000-4000-8000-000000000002'
  and blocked_id = '00000000-0000-4000-8000-000000000001';

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);

insert into public.connections (id, sender_id, receiver_id, status)
values (
  '50000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000001',
  'accepted'
);

insert into public.conversations (id, participant_low, participant_high)
values (
  '60000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000002'
);

insert into public.conversation_members (conversation_id, user_id)
values
  ('60000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001'),
  ('60000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002');

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);

insert into public.messages (id, conversation_id, sender_id, content)
values (
  '70000000-0000-4000-8000-000000000001',
  '60000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000001',
  'Unread message for suspended-session test.'
);

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);

insert into public.groups (id, name, slug, description, sport, country, owner_id)
values (
  '80000000-0000-4000-8000-000000000001',
  'Suspension Test Group',
  'suspension-test-group',
  'Disposable group for suspended-session test coverage.',
  'Running',
  'France',
  '00000000-0000-4000-8000-000000000002'
);

insert into public.group_members (group_id, user_id, role, status)
values
  ('80000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', 'owner', 'active'),
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', 'member', 'active');

insert into public.group_posts (id, group_id, author_id, content)
values (
  '90000000-0000-4000-8000-000000000001',
  '80000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000002',
  'Disposable post for suspended-session test coverage.'
);

insert into public.group_post_comments (id, post_id, author_id, content)
values (
  'a0000000-0000-4000-8000-000000000001',
  '90000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000002',
  'Disposable comment for suspended-session test coverage.'
);

insert into storage.objects (bucket_id, name, owner_id, metadata)
values (
  'group-avatars',
  '00000000-0000-4000-8000-000000000002/80000000-0000-4000-8000-000000000001/suspended-update.jpg',
  '00000000-0000-4000-8000-000000000002',
  '{}'::jsonb
);

insert into public.user_blocks (blocker_id, blocked_id)
values ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001');

insert into public.user_suspensions (user_id, reason, suspended_by)
values (
  '00000000-0000-4000-8000-000000000002',
  'Disposable active-session suspension',
  '00000000-0000-4000-8000-000000000003'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);

select ok(
  public.is_current_user_suspended(),
  'the current suspended session is identified without exposing suspension rows'
);

select lives_ok(
  $$ select id, display_name from public.profiles where id = auth.uid() $$,
  'a suspended existing session retains its own profile read access'
);

select throws_ok(
  $$ update public.profiles set bio = 'blocked' where id = auth.uid() $$,
  '42501', 'Account suspended',
  'a suspended existing session cannot update its profile'
);

select throws_ok(
  $$ insert into public.user_sports (user_id, sport_id, sport_name) values (auth.uid(), 'running', 'Running') $$,
  '42501', 'Account suspended',
  'a suspended existing session cannot add sports'
);

select throws_ok(
  $$ insert into public.user_availability (user_id, day_of_week, time_period) values (auth.uid(), 1, 'morning') $$,
  '42501', 'Account suspended',
  'a suspended existing session cannot add availability'
);

select throws_ok(
  $$ delete from public.connections where id = '50000000-0000-4000-8000-000000000001' $$,
  '42501', 'Account suspended',
  'a suspended existing session cannot delete a connection'
);

select throws_ok(
  $$ select public.get_or_create_direct_conversation('00000000-0000-4000-8000-000000000001') $$,
  '42501', 'Messaging unavailable',
  'a suspended existing session cannot create or change direct-conversation relationships'
);

select throws_ok(
  $$ insert into public.messages (conversation_id, sender_id, content) values ('60000000-0000-4000-8000-000000000001', auth.uid(), 'blocked') $$,
  '42501', 'Account suspended',
  'a suspended existing session cannot send messages'
);

select throws_ok(
  $$ select public.mark_direct_conversation_read('60000000-0000-4000-8000-000000000001') $$,
  '42501', 'Account suspended',
  'a suspended existing session cannot create message read markers'
);

select throws_ok(
  $$ update public.groups set description = 'This update must be rejected for a suspended existing session.' where id = '80000000-0000-4000-8000-000000000001' $$,
  '42501', 'Account suspended',
  'a suspended existing session cannot update groups'
);

select throws_ok(
  $$ select public.leave_group('10000000-0000-4000-8000-000000000001') $$,
  '42501', 'Account suspended',
  'a suspended existing session cannot change memberships through RPC'
);

select throws_ok(
  $$ insert into public.group_posts (group_id, author_id, content) values ('80000000-0000-4000-8000-000000000001', auth.uid(), 'blocked') $$,
  '42501', 'Account suspended',
  'a suspended existing session cannot create group posts'
);

select throws_ok(
  $$ insert into public.group_post_comments (post_id, author_id, content) values ('90000000-0000-4000-8000-000000000001', auth.uid(), 'blocked') $$,
  '42501', 'Account suspended',
  'a suspended existing session cannot create comments'
);

select throws_ok(
  $$ insert into public.group_post_likes (post_id, user_id) values ('90000000-0000-4000-8000-000000000001', auth.uid()) $$,
  '42501', 'Account suspended',
  'a suspended existing session cannot create post likes'
);

select throws_ok(
  $$ insert into public.group_comment_likes (comment_id, user_id) values ('a0000000-0000-4000-8000-000000000001', auth.uid()) $$,
  '42501', 'Account suspended',
  'a suspended existing session cannot create comment likes'
);

select throws_ok(
  $$ delete from public.user_blocks where blocker_id = auth.uid() $$,
  '42501', 'Account suspended',
  'a suspended existing session cannot remove blocks'
);

select throws_ok(
  $$ insert into public.reports (reporter_id, target_type, target_id, reason) values (auth.uid(), 'user', '00000000-0000-4000-8000-000000000001', 'spam') $$,
  '42501', 'Account suspended',
  'a suspended existing session cannot submit reports'
);

select throws_ok(
  $$ insert into storage.objects (bucket_id, name, owner_id) values ('avatars', auth.uid()::text || '/suspended-upload.jpg', auth.uid()::text) $$,
  '42501', 'new row violates row-level security policy "suspended users cannot insert storage objects" for table "objects"',
  'a suspended existing session cannot upload storage objects'
);

select is_empty(
  $$
    update storage.objects
    set metadata = '{"suspended": true}'::jsonb
    where bucket_id = 'group-avatars'
      and name = '00000000-0000-4000-8000-000000000002/80000000-0000-4000-8000-000000000001/suspended-update.jpg'
    returning id
  $$,
  'a suspended existing session cannot update its otherwise-authorized storage object'
);

select ok(
  (select count(*) from pg_policies
   where schemaname = 'storage'
     and tablename = 'objects'
     and policyname in (
       'suspended users cannot insert storage objects',
       'suspended users cannot update storage objects',
       'suspended users cannot delete storage objects'
     )
     and permissive = 'RESTRICTIVE') = 3,
  'all storage mutation operations have restrictive suspended-session policies'
);

select lives_ok(
  $$
    set local role service_role;
    select set_config('request.jwt.claim.sub', '', true);
    delete from public.group_posts where id = '90000000-0000-4000-8000-000000000001';
    reset role;
  $$,
  'service-role moderation can still remove content from a suspended user'
);

reset role;
select set_config('request.jwt.claim.sub', '', true);
select * from finish();
rollback;
