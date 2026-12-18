-- Add sports sessions & RSVPs, positive trust kudos, ready-this-week status,
-- coarse privacy-safe coordinates on public_profiles, real-time notifications,
-- and safe anonymous public group preview RPCs.

alter table public.profiles
  add column if not exists ready_this_week boolean not null default false,
  add column if not exists ready_until timestamptz;

create or replace view public.public_profiles
with (security_barrier = true, security_invoker = false)
as
select
  profile.id,
  profile.display_name,
  profile.avatar_url,
  case
    when profile.birth_date is null then null
    else extract(year from age(current_date, profile.birth_date))::integer
  end as age,
  profile.bio,
  case
    when profile.location_visibility = 'city' then profile.city_name
    else null
  end as city_name,
  case
    when profile.location_visibility in ('city', 'approximate') then profile.country_name
    else null
  end as country_name,
  profile.languages,
  profile.looking_for,
  (
    coalesce(profile.ready_this_week, false)
    and (profile.ready_until is null or profile.ready_until > now())
  ) as ready_this_week,
  case
    when profile.location_visibility in ('city', 'approximate') and profile.latitude is not null
      then round(profile.latitude::numeric, 2)::double precision
    else null
  end as approx_latitude,
  case
    when profile.location_visibility in ('city', 'approximate') and profile.longitude is not null
      then round(profile.longitude::numeric, 2)::double precision
    else null
  end as approx_longitude
from public.profiles as profile
where auth.uid() is not null
  and not public.is_current_user_suspended()
  and profile.profile_visibility = 'public'
  and not exists (
    select 1
    from public.user_suspensions as suspension
    where suspension.user_id = profile.id
  )
  and not exists (
    select 1
    from public.user_blocks as block
    where (block.blocker_id = auth.uid() and block.blocked_id = profile.id)
       or (block.blocker_id = profile.id and block.blocked_id = auth.uid())
  );

revoke all on table public.public_profiles from public, anon, authenticated;
grant select on table public.public_profiles to authenticated;

-- 1. Sports sessions & RSVPs (group meetups or direct room sessions).
create table if not exists public.sport_sessions (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users(id) on delete cascade,
  group_id uuid references public.groups(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 100),
  sport text not null check (char_length(btrim(sport)) between 2 and 100),
  starts_at timestamptz not null,
  duration_minutes integer not null default 60 check (duration_minutes between 15 and 480),
  location_label text not null check (char_length(btrim(location_label)) between 2 and 160),
  city text check (city is null or char_length(btrim(city)) <= 100),
  country text check (country is null or char_length(btrim(country)) <= 100),
  max_participants integer not null default 6 check (max_participants between 2 and 100),
  notes text check (notes is null or char_length(notes) <= 600),
  status text not null default 'scheduled' check (status in ('scheduled', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sport_sessions_scope_check check (
    (group_id is not null and conversation_id is null)
    or (group_id is null and conversation_id is not null)
  )
);

create index if not exists sport_sessions_group_idx
  on public.sport_sessions (group_id, starts_at asc)
  where group_id is not null;

create index if not exists sport_sessions_conversation_idx
  on public.sport_sessions (conversation_id, starts_at asc)
  where conversation_id is not null;

create table if not exists public.session_rsvps (
  session_id uuid not null references public.sport_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null check (status in ('going', 'interested')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (session_id, user_id)
);

create index if not exists session_rsvps_user_idx
  on public.session_rsvps (user_id, status);

create trigger sport_sessions_updated
before update on public.sport_sessions
for each row execute function public.set_updated_at();

create trigger session_rsvps_updated
before update on public.session_rsvps
for each row execute function public.set_updated_at();

create trigger suspension_write_sport_sessions
before insert or update or delete on public.sport_sessions
for each row execute function moderation_private.enforce_suspension_write();

create trigger suspension_write_session_rsvps
before insert or update or delete on public.session_rsvps
for each row execute function moderation_private.enforce_suspension_write();

alter table public.sport_sessions enable row level security;
alter table public.session_rsvps enable row level security;

revoke all on table public.sport_sessions from public, anon, authenticated;
revoke all on table public.session_rsvps from public, anon, authenticated;
grant select on table public.sport_sessions to authenticated;
grant select on table public.session_rsvps to authenticated;

create policy "visible sport sessions"
on public.sport_sessions for select to authenticated
using (
  not public.is_current_user_suspended()
  and (
    (
      group_id is not null
      and exists (
        select 1 from public.groups g
        where g.id = sport_sessions.group_id
          and (g.privacy = 'public' or public.is_active_group_member(g.id))
      )
    )
    or (
      conversation_id is not null
      and exists (
        select 1 from public.conversations c
        where c.id = sport_sessions.conversation_id
          and auth.uid() in (c.participant_low, c.participant_high)
      )
    )
  )
);

create policy "visible session rsvps"
on public.session_rsvps for select to authenticated
using (
  not public.is_current_user_suspended()
  and exists (
    select 1 from public.sport_sessions s
    where s.id = session_rsvps.session_id
  )
);

create or replace function public.create_sport_session(
  session_title text,
  session_sport text,
  session_starts_at timestamptz,
  session_duration_minutes integer,
  session_location_label text,
  session_max_participants integer,
  session_notes text default null,
  target_group_id uuid default null,
  target_conversation_id uuid default null,
  session_city text default null,
  session_country text default null
)
returns public.sport_sessions
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  created_session public.sport_sessions;
  conv_row public.conversations;
  group_row public.groups;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if public.is_current_user_suspended() then
    raise exception 'Account suspended' using errcode = '42501';
  end if;

  if (target_group_id is null and target_conversation_id is null)
    or (target_group_id is not null and target_conversation_id is not null) then
    raise exception 'Specify either a group or a conversation' using errcode = '22023';
  end if;

  if session_starts_at < now() - interval '15 minutes' then
    raise exception 'Session start time must be in the future' using errcode = '22023';
  end if;

  perform moderation_private.consume_limit(auth.uid(), 'session_create', 15, 3600);

  if target_group_id is not null then
    select * into group_row from public.groups where id = target_group_id;
    if not found then
      raise exception 'Group not found';
    end if;
    if not public.is_active_group_member(target_group_id) then
      raise exception 'Active group membership required' using errcode = '42501';
    end if;
  else
    select * into conv_row from public.conversations where id = target_conversation_id;
    if not found then
      raise exception 'Conversation not found';
    end if;
    if auth.uid() not in (conv_row.participant_low, conv_row.participant_high) then
      raise exception 'Conversation membership required' using errcode = '42501';
    end if;
  end if;

  insert into public.sport_sessions (
    host_id,
    group_id,
    conversation_id,
    title,
    sport,
    starts_at,
    duration_minutes,
    location_label,
    city,
    country,
    max_participants,
    notes
  )
  values (
    auth.uid(),
    target_group_id,
    target_conversation_id,
    btrim(session_title),
    btrim(session_sport),
    session_starts_at,
    least(greatest(coalesce(session_duration_minutes, 60), 15), 480),
    btrim(session_location_label),
    coalesce(nullif(btrim(session_city), ''), group_row.city),
    coalesce(nullif(btrim(session_country), ''), group_row.country),
    least(greatest(coalesce(session_max_participants, case when target_conversation_id is not null then 2 else 6 end), 2), 100),
    nullif(btrim(coalesce(session_notes, '')), '')
  )
  returning * into created_session;

  insert into public.session_rsvps (session_id, user_id, status)
  values (created_session.id, auth.uid(), 'going')
  on conflict (session_id, user_id) do update set status = 'going', updated_at = now();

  return created_session;
end;
$$;

revoke all on function public.create_sport_session(text, text, timestamptz, integer, text, integer, text, uuid, uuid, text, text) from public, anon;
grant execute on function public.create_sport_session(text, text, timestamptz, integer, text, integer, text, uuid, uuid, text, text) to authenticated;

create or replace function public.rsvp_sport_session(
  target_session_id uuid,
  next_status text
)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  session_row public.sport_sessions;
  conv_row public.conversations;
  going_count integer;
  existing_status text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if public.is_current_user_suspended() then
    raise exception 'Account suspended' using errcode = '42501';
  end if;

  if next_status not in ('going', 'interested', 'leave') then
    raise exception 'Invalid RSVP status' using errcode = '22023';
  end if;

  perform moderation_private.consume_limit(auth.uid(), 'session_rsvp', 60, 3600);

  select * into session_row
  from public.sport_sessions
  where id = target_session_id
  for update;

  if not found then
    raise exception 'Session not found';
  end if;

  if session_row.status <> 'scheduled' then
    raise exception 'This session has been cancelled' using errcode = '22023';
  end if;

  if session_row.group_id is not null then
    if not public.is_active_group_member(session_row.group_id) then
      raise exception 'Join the group before joining its sessions' using errcode = '42501';
    end if;
  else
    select * into conv_row from public.conversations where id = session_row.conversation_id;
    if not found or auth.uid() not in (conv_row.participant_low, conv_row.participant_high) then
      raise exception 'Conversation membership required' using errcode = '42501';
    end if;
  end if;

  if public.is_blocked_between(session_row.host_id) then
    raise exception 'Cannot RSVP to this session' using errcode = '42501';
  end if;

  if next_status = 'leave' then
    if session_row.host_id = auth.uid() then
      raise exception 'Session host cannot leave without cancelling the session' using errcode = '42501';
    end if;
    delete from public.session_rsvps
    where session_id = target_session_id and user_id = auth.uid();
    return 'left';
  end if;

  select status into existing_status
  from public.session_rsvps
  where session_id = target_session_id and user_id = auth.uid();

  if next_status = 'going' and existing_status is distinct from 'going' then
    select count(*)::integer into going_count
    from public.session_rsvps
    where session_id = target_session_id and status = 'going';

    if going_count >= session_row.max_participants then
      raise exception 'This session is already full' using errcode = '22023';
    end if;
  end if;

  insert into public.session_rsvps (session_id, user_id, status)
  values (target_session_id, auth.uid(), next_status)
  on conflict (session_id, user_id) do update set
    status = excluded.status,
    updated_at = now();

  return next_status;
end;
$$;

revoke all on function public.rsvp_sport_session(uuid, text) from public, anon;
grant execute on function public.rsvp_sport_session(uuid, text) to authenticated;

create or replace function public.cancel_sport_session(target_session_id uuid)
returns public.sport_sessions
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  session_row public.sport_sessions;
  updated_row public.sport_sessions;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if public.is_current_user_suspended() then
    raise exception 'Account suspended' using errcode = '42501';
  end if;

  select * into session_row from public.sport_sessions where id = target_session_id;
  if not found then
    raise exception 'Session not found';
  end if;

  if session_row.host_id <> auth.uid()
    and not (session_row.group_id is not null and public.can_moderate_group(session_row.group_id)) then
    raise exception 'Only the host or a group moderator can cancel this session' using errcode = '42501';
  end if;

  update public.sport_sessions
  set status = 'cancelled', updated_at = now()
  where id = target_session_id
  returning * into updated_row;

  return updated_row;
end;
$$;

revoke all on function public.cancel_sport_session(uuid) from public, anon;
grant execute on function public.cancel_sport_session(uuid) to authenticated;

-- 2. Positive-only Trust Kudos
create table if not exists public.athlete_kudos (
  id uuid primary key default gen_random_uuid(),
  from_user_id uuid not null references auth.users(id) on delete cascade,
  to_user_id uuid not null references auth.users(id) on delete cascade,
  badge text not null check (badge in ('on_time', 'great_energy', 'welcoming', 'team_player')),
  created_at timestamptz not null default now(),
  constraint athlete_kudos_not_self check (from_user_id <> to_user_id),
  constraint athlete_kudos_unique unique (from_user_id, to_user_id, badge)
);

create index if not exists athlete_kudos_to_user_idx
  on public.athlete_kudos (to_user_id, badge);

create trigger suspension_write_athlete_kudos
before insert or update or delete on public.athlete_kudos
for each row execute function moderation_private.enforce_suspension_write();

alter table public.athlete_kudos enable row level security;
revoke all on table public.athlete_kudos from public, anon, authenticated;
grant select on table public.athlete_kudos to authenticated;

create policy "view kudos for visible profiles"
on public.athlete_kudos for select to authenticated
using (
  not public.is_current_user_suspended()
  and (
    auth.uid() in (from_user_id, to_user_id)
    or exists (select 1 from public.public_profiles p where p.id = to_user_id)
  )
);

create or replace function public.can_endorse_athlete(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and target_user_id <> auth.uid()
    and not public.is_current_user_suspended()
    and not public.is_blocked_between(target_user_id)
    and (
      exists (
        select 1 from public.connections c
        where c.status = 'accepted'
          and (
            (c.sender_id = auth.uid() and c.receiver_id = target_user_id)
            or (c.sender_id = target_user_id and c.receiver_id = auth.uid())
          )
      )
      or exists (
        select 1
        from public.session_rsvps r1
        join public.session_rsvps r2 on r2.session_id = r1.session_id
        where r1.user_id = auth.uid()
          and r2.user_id = target_user_id
          and r1.status = 'going'
          and r2.status = 'going'
      )
    )
$$;

revoke all on function public.can_endorse_athlete(uuid) from public, anon;
grant execute on function public.can_endorse_athlete(uuid) to authenticated;

create or replace function public.toggle_athlete_kudo(
  target_user_id uuid,
  badge_name text
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  existing_id uuid;
begin
  if badge_name not in ('on_time', 'great_energy', 'welcoming', 'team_player') then
    raise exception 'Invalid badge name' using errcode = '22023';
  end if;

  if not public.can_endorse_athlete(target_user_id) then
    raise exception 'Connect or share a session before leaving kudos' using errcode = '42501';
  end if;

  perform moderation_private.consume_limit(auth.uid(), 'kudo_toggle', 40, 3600);

  select id into existing_id
  from public.athlete_kudos
  where from_user_id = auth.uid()
    and to_user_id = target_user_id
    and badge = badge_name;

  if existing_id is not null then
    delete from public.athlete_kudos where id = existing_id;
    return false;
  end if;

  insert into public.athlete_kudos (from_user_id, to_user_id, badge)
  values (auth.uid(), target_user_id, badge_name);

  return true;
end;
$$;

revoke all on function public.toggle_athlete_kudo(uuid, text) from public, anon;
grant execute on function public.toggle_athlete_kudo(uuid, text) to authenticated;

create or replace function public.get_athlete_trust_summary(target_user_id uuid)
returns table (
  on_time_count integer,
  great_energy_count integer,
  welcoming_count integer,
  team_player_count integer,
  total_kudos integer,
  sessions_attended integer,
  can_endorse boolean,
  viewer_badges text[]
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce((select count(*)::integer from public.athlete_kudos where to_user_id = target_user_id and badge = 'on_time'), 0),
    coalesce((select count(*)::integer from public.athlete_kudos where to_user_id = target_user_id and badge = 'great_energy'), 0),
    coalesce((select count(*)::integer from public.athlete_kudos where to_user_id = target_user_id and badge = 'welcoming'), 0),
    coalesce((select count(*)::integer from public.athlete_kudos where to_user_id = target_user_id and badge = 'team_player'), 0),
    coalesce((select count(*)::integer from public.athlete_kudos where to_user_id = target_user_id), 0),
    coalesce((
      select count(*)::integer
      from public.session_rsvps r
      join public.sport_sessions s on s.id = r.session_id
      where r.user_id = target_user_id
        and r.status = 'going'
        and s.status = 'scheduled'
    ), 0),
    public.can_endorse_athlete(target_user_id),
    coalesce(array(
      select badge
      from public.athlete_kudos
      where from_user_id = auth.uid()
        and to_user_id = target_user_id
    ), '{}'::text[])
$$;

revoke all on function public.get_athlete_trust_summary(uuid) from public, anon;
grant execute on function public.get_athlete_trust_summary(uuid) to authenticated;

-- 3. In-app Notifications (Realtime)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (
    kind in (
      'message',
      'connection_request',
      'connection_accepted',
      'group_approved',
      'session_created',
      'session_rsvp',
      'kudo_received'
    )
  ),
  actor_id uuid references auth.users(id) on delete set null,
  title text not null,
  body text,
  href text,
  metadata jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_unread_idx
  on public.notifications (user_id, read_at, created_at desc);

alter table public.notifications enable row level security;
revoke all on table public.notifications from public, anon, authenticated;
grant select, update(read_at) on table public.notifications to authenticated;

create policy "users read own notifications"
on public.notifications for select to authenticated
using (
  not public.is_current_user_suspended()
  and auth.uid() = user_id
);

create policy "users mark own notifications read"
on public.notifications for update to authenticated
using (
  not public.is_current_user_suspended()
  and auth.uid() = user_id
)
with check (
  auth.uid() = user_id
);

create or replace function public.mark_notifications_read(target_notification_id uuid default null)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  updated_count integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if target_notification_id is not null then
    update public.notifications
    set read_at = coalesce(read_at, now())
    where id = target_notification_id
      and user_id = auth.uid();
  else
    update public.notifications
    set read_at = now()
    where user_id = auth.uid()
      and read_at is null;
  end if;

  get diagnostics updated_count = row_count;
  return updated_count;
end;
$$;

revoke all on function public.mark_notifications_read(uuid) from public, anon;
grant execute on function public.mark_notifications_read(uuid) to authenticated;

create or replace function moderation_private.notify_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_name text;
  conv_row public.conversations;
  recipient_id uuid;
  group_row public.groups;
  session_row public.sport_sessions;
begin
  if tg_table_name = 'connections' then
    if tg_op = 'INSERT' and new.status = 'pending' then
      select display_name into actor_name from public.profiles where id = new.sender_id;
      insert into public.notifications (user_id, kind, actor_id, title, href, metadata)
      values (
        new.receiver_id,
        'connection_request',
        new.sender_id,
        coalesce(actor_name, 'Athlete'),
        '/connections',
        jsonb_build_object('actorName', coalesce(actor_name, ''))
      );
    elsif tg_op = 'UPDATE' and old.status = 'pending' and new.status = 'accepted' then
      select display_name into actor_name from public.profiles where id = new.receiver_id;
      insert into public.notifications (user_id, kind, actor_id, title, href, metadata)
      values (
        new.sender_id,
        'connection_accepted',
        new.receiver_id,
        coalesce(actor_name, 'Athlete'),
        '/connections',
        jsonb_build_object('actorName', coalesce(actor_name, ''))
      );
    end if;

  elsif tg_table_name = 'messages' and tg_op = 'INSERT' then
    select * into conv_row from public.conversations where id = new.conversation_id;
    if found then
      recipient_id := case
        when conv_row.participant_low = new.sender_id then conv_row.participant_high
        else conv_row.participant_low
      end;
      if recipient_id is not null and recipient_id <> new.sender_id then
        select display_name into actor_name from public.profiles where id = new.sender_id;
        insert into public.notifications (user_id, kind, actor_id, title, body, href, metadata)
        values (
          recipient_id,
          'message',
          new.sender_id,
          coalesce(actor_name, 'Athlete'),
          left(new.content, 120),
          '/rooms/' || new.conversation_id::text,
          jsonb_build_object('actorName', coalesce(actor_name, ''), 'conversationId', new.conversation_id)
        );
      end if;
    end if;

  elsif tg_table_name = 'group_members' then
    if (tg_op = 'UPDATE' and old.status = 'pending' and new.status = 'active') then
      select * into group_row from public.groups where id = new.group_id;
      if found then
        insert into public.notifications (user_id, kind, actor_id, title, href, metadata)
        values (
          new.user_id,
          'group_approved',
          group_row.owner_id,
          group_row.name,
          '/groups/' || group_row.id::text,
          jsonb_build_object('groupName', group_row.name, 'groupId', group_row.id)
        );
      end if;
    end if;

  elsif tg_table_name = 'sport_sessions' and tg_op = 'INSERT' then
    if new.group_id is not null then
      select * into group_row from public.groups where id = new.group_id;
      insert into public.notifications (user_id, kind, actor_id, title, body, href, metadata)
      select
        gm.user_id,
        'session_created',
        new.host_id,
        new.title,
        new.sport,
        '/groups/' || new.group_id::text,
        jsonb_build_object('sessionId', new.id, 'sport', new.sport, 'groupName', coalesce(group_row.name, ''))
      from public.group_members gm
      where gm.group_id = new.group_id
        and gm.status = 'active'
        and gm.user_id <> new.host_id;
    elsif new.conversation_id is not null then
      select * into conv_row from public.conversations where id = new.conversation_id;
      if found then
        recipient_id := case
          when conv_row.participant_low = new.host_id then conv_row.participant_high
          else conv_row.participant_low
        end;
        if recipient_id is not null and recipient_id <> new.host_id then
          insert into public.notifications (user_id, kind, actor_id, title, body, href, metadata)
          values (
            recipient_id,
            'session_created',
            new.host_id,
            new.title,
            new.sport,
            '/rooms/' || new.conversation_id::text,
            jsonb_build_object('sessionId', new.id, 'sport', new.sport)
          );
        end if;
      end if;
    end if;

  elsif tg_table_name = 'session_rsvps' and tg_op = 'INSERT' then
    select * into session_row from public.sport_sessions where id = new.session_id;
    if found and session_row.host_id <> new.user_id then
      select display_name into actor_name from public.profiles where id = new.user_id;
      insert into public.notifications (user_id, kind, actor_id, title, body, href, metadata)
      values (
        session_row.host_id,
        'session_rsvp',
        new.user_id,
        coalesce(actor_name, 'Athlete'),
        session_row.title,
        case
          when session_row.group_id is not null then '/groups/' || session_row.group_id::text
          else '/rooms/' || session_row.conversation_id::text
        end,
        jsonb_build_object('actorName', coalesce(actor_name, ''), 'sessionTitle', session_row.title)
      );
    end if;

  elsif tg_table_name = 'athlete_kudos' and tg_op = 'INSERT' then
    select display_name into actor_name from public.profiles where id = new.from_user_id;
    insert into public.notifications (user_id, kind, actor_id, title, body, href, metadata)
    values (
      new.to_user_id,
      'kudo_received',
      new.from_user_id,
      coalesce(actor_name, 'Athlete'),
      new.badge,
      '/players/' || new.to_user_id::text,
      jsonb_build_object('actorName', coalesce(actor_name, ''), 'badge', new.badge)
    );
  end if;

  return new;
end;
$$;

revoke all on function moderation_private.notify_event() from public, anon, authenticated;

create trigger notify_on_connection_event
after insert or update on public.connections
for each row execute function moderation_private.notify_event();

create trigger notify_on_message_event
after insert on public.messages
for each row execute function moderation_private.notify_event();

create trigger notify_on_group_member_approved
after update on public.group_members
for each row execute function moderation_private.notify_event();

create trigger notify_on_session_created
after insert on public.sport_sessions
for each row execute function moderation_private.notify_event();

create trigger notify_on_session_rsvp
after insert on public.session_rsvps
for each row execute function moderation_private.notify_event();

create trigger notify_on_kudo_received
after insert on public.athlete_kudos
for each row execute function moderation_private.notify_event();

do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

-- 4. Privacy-safe public group previews (allow-listed fields only; zero user IDs or private groups).
create or replace function public.list_public_groups_preview(
  page_limit integer default 12
)
returns table (
  id uuid,
  slug text,
  name text,
  description text,
  sport text,
  city text,
  country text,
  member_count integer,
  last_activity_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    g.id,
    g.slug,
    g.name,
    left(g.description, 220) as description,
    g.sport,
    g.city,
    g.country,
    g.member_count,
    g.last_activity_at
  from public.groups as g
  where g.privacy = 'public'
  order by g.last_activity_at desc nulls last, g.member_count desc
  limit least(greatest(coalesce(page_limit, 12), 1), 36)
$$;

revoke all on function public.list_public_groups_preview(integer) from public;
grant execute on function public.list_public_groups_preview(integer) to anon, authenticated;
