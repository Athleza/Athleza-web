-- Security Hardening Migration (v2):
-- 1. Ensure profile privacy columns exist (idempotent if 20260815 was not yet applied) and
--    restore strict 18+ adult birth_date filter on public.public_profiles.
-- 2. Harden public.get_athlete_trust_summary() to require authentication, non-suspended caller,
--    and block/visibility checks (when 20260814 trust tables are present).
-- 3. Enforce is_current_user_suspended() inside public.mark_notifications_read() (when present).
-- 4. Reject path traversal sequences ('..') in moderation_private.assert_safe_storage_url().
-- 5. Exclude blocked and suspended users from group sport_session notification fan-out (when present).

alter table public.profiles
  add column if not exists ready_this_week boolean not null default false,
  add column if not exists ready_until timestamptz,
  add column if not exists show_on_map boolean not null default false;

-- 1. Restore 18+ enforcement on public.public_profiles while keeping opt-in map privacy.
create or replace view public.public_profiles
with (security_barrier = true, security_invoker = false)
as
select
  profile.id,
  profile.display_name,
  profile.avatar_url,
  extract(year from age(current_date, profile.birth_date))::integer as age,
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
    when coalesce(profile.show_on_map, false)
      and profile.location_visibility in ('city', 'approximate')
      and profile.latitude is not null
      then round(profile.latitude::numeric, 2)::double precision
    else null
  end as approx_latitude,
  case
    when coalesce(profile.show_on_map, false)
      and profile.location_visibility in ('city', 'approximate')
      and profile.longitude is not null
      then round(profile.longitude::numeric, 2)::double precision
    else null
  end as approx_longitude,
  coalesce(profile.show_on_map, false) as show_on_map
from public.profiles as profile
where auth.uid() is not null
  and not public.is_current_user_suspended()
  and profile.profile_visibility = 'public'
  and profile.birth_date is not null
  and profile.birth_date <= (current_date - interval '18 years')::date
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

-- 2. Reject path traversal sequences in storage URLs.
create or replace function moderation_private.assert_safe_storage_url(url_value text, expected_bucket text)
returns void
language plpgsql
immutable
set search_path = ''
as $$
declare
  pattern text;
begin
  if url_value is null then
    return;
  end if;

  if url_value ~ '\.\.' or url_value ~* '%2e' or url_value ~ '\\' then
    raise exception using errcode = '22023', message = 'Invalid media storage URL';
  end if;

  pattern := '^https://[a-z0-9-]+\.supabase\.co/storage/v1/object/public/' || expected_bucket || '/[^?#\s]+(\?[^#\s]*)?$';
  if url_value ~ pattern then
    return;
  end if;

  pattern := '^http://(127\.0\.0\.1|localhost):[0-9]+/storage/v1/object/public/' || expected_bucket || '/[^?#\s]+(\?[^#\s]*)?$';
  if url_value ~ pattern then
    return;
  end if;

  raise exception using errcode = '22023', message = 'Invalid media storage URL';
end;
$$;

revoke all on function moderation_private.assert_safe_storage_url(text, text) from public, anon, authenticated;

-- 3. Harden 20260814 RPCs & notification trigger when those tables are present.
do $$
begin
  if to_regclass('public.athlete_kudos') is not null
     and to_regclass('public.session_rsvps') is not null
     and to_regclass('public.sport_sessions') is not null then
    execute $fn$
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
      as $body$
        with viewer_access as (
          select
            auth.uid() is not null
            and not public.is_current_user_suspended()
            and (
              target_user_id = auth.uid()
              or (
                not public.is_blocked_between(target_user_id)
                and exists (
                  select 1
                  from public.public_profiles as visible_profile
                  where visible_profile.id = target_user_id
                )
              )
            ) as allowed
        )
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
        from viewer_access
        where viewer_access.allowed
      $body$;
    $fn$;
    revoke all on function public.get_athlete_trust_summary(uuid) from public, anon;
    grant execute on function public.get_athlete_trust_summary(uuid) to authenticated;
  end if;

  if to_regclass('public.notifications') is not null then
    execute $fn$
      create or replace function public.mark_notifications_read(target_notification_id uuid default null)
      returns integer
      language plpgsql
      volatile
      security definer
      set search_path = ''
      as $body$
      declare
        updated_count integer;
      begin
        if auth.uid() is null then
          raise exception 'Authentication required' using errcode = '42501';
        end if;

        if public.is_current_user_suspended() then
          raise exception 'Account suspended' using errcode = '42501';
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
      $body$;
    $fn$;
    revoke all on function public.mark_notifications_read(uuid) from public, anon;
    grant execute on function public.mark_notifications_read(uuid) to authenticated;

    if to_regclass('public.sport_sessions') is not null then
      execute $fn$
        create or replace function moderation_private.notify_event()
        returns trigger
        language plpgsql
        security definer
        set search_path = ''
        as $body$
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
                and gm.user_id <> new.host_id
                and not exists (
                  select 1 from public.user_suspensions s where s.user_id = gm.user_id
                )
                and not exists (
                  select 1 from public.user_blocks b
                  where (b.blocker_id = gm.user_id and b.blocked_id = new.host_id)
                     or (b.blocker_id = new.host_id and b.blocked_id = gm.user_id)
                );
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
        $body$;
      $fn$;
      revoke all on function moderation_private.notify_event() from public, anon, authenticated;
    end if;
  end if;
end;
$$;
