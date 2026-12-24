-- Security Hardening (v3): Email alerts & matching-group notification safeguards.
-- 1. Exclude suspended users and unconfirmed accounts from new_matching_group fan-out.
-- 2. Never deliver transactional email alerts to unconfirmed emails (prevents third-party
--    signup spam abuse) or suspended/banned accounts.

create or replace function moderation_private.notify_new_public_group()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_city text;
  normalized_sport text;
begin
  if new.privacy <> 'public' then
    return new;
  end if;

  normalized_city := nullif(lower(btrim(coalesce(new.city, ''))), '');
  normalized_sport := nullif(lower(btrim(coalesce(new.sport, ''))), '');

  insert into public.notifications (user_id, kind, actor_id, title, body, href, metadata)
  select
    matched.user_id,
    'new_matching_group',
    new.owner_id,
    new.name,
    concat_ws(' · ', nullif(btrim(new.sport), ''), nullif(btrim(coalesce(new.city, '')), '')),
    '/groups/' || new.id::text,
    jsonb_build_object(
      'groupId', new.id,
      'groupName', new.name,
      'sport', new.sport,
      'city', coalesce(new.city, ''),
      'country', new.country,
      'matchCity', matched.city_match,
      'matchSport', matched.sport_match
    )
  from (
    select
      p.id as user_id,
      (
        normalized_city is not null
        and lower(btrim(coalesce(p.city_name, ''))) = normalized_city
      ) as city_match,
      (
        normalized_sport is not null
        and exists (
          select 1
          from public.user_sports us
          where us.user_id = p.id
            and lower(btrim(coalesce(us.sport_name, ''))) = normalized_sport
        )
      ) as sport_match
    from public.profiles p
    join auth.users u on u.id = p.id
    where p.id <> new.owner_id
      and u.email_confirmed_at is not null
      and not exists (
        select 1
        from public.user_suspensions s
        where s.user_id = p.id
      )
      and not exists (
        select 1
        from public.user_blocks ub
        where (ub.blocker_id = p.id and ub.blocked_id = new.owner_id)
           or (ub.blocker_id = new.owner_id and ub.blocked_id = p.id)
      )
  ) as matched
  where matched.city_match or matched.sport_match
  order by
    (matched.city_match and matched.sport_match) desc,
    matched.city_match desc,
    matched.sport_match desc
  limit 200;

  return new;
end;
$$;

revoke all on function moderation_private.notify_new_public_group() from public, anon, authenticated;

create or replace function public.claim_pending_email_notifications(
  batch_limit integer default 25
)
returns table (
  notification_id uuid,
  user_id uuid,
  recipient_email text,
  recipient_name text,
  recipient_languages text[],
  kind text,
  title text,
  body text,
  href text,
  metadata jsonb,
  created_at timestamptz
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  safe_limit integer := least(greatest(coalesce(batch_limit, 25), 1), 100);
begin
  -- Mark unconfirmed, suspended, opted-out, non-emailable, cooled-down, or stale (>72h) rows.
  update public.notifications n
  set
    email_sent_at = now(),
    email_error = case
      when n.created_at < now() - interval '72 hours' then 'skipped_stale'
      when u.email_confirmed_at is null then 'skipped_unconfirmed_email'
      when exists (
        select 1 from public.user_suspensions s where s.user_id = u.id
      ) then 'skipped_suspended_user'
      when n.kind = 'kudo_received' then 'skipped_in_app_only'
      when n.kind = 'message' and exists (
        select 1
        from public.notifications prev
        where prev.user_id = n.user_id
          and prev.kind = 'message'
          and prev.actor_id is not distinct from n.actor_id
          and prev.email_sent_at is not null
          and prev.email_error is null
          and prev.email_sent_at > now() - interval '6 hours'
      ) then 'skipped_message_cooldown'
      else 'skipped_by_preference'
    end
  from auth.users u
  left join public.email_alert_preferences pref on pref.user_id = u.id
  where n.user_id = u.id
    and n.email_sent_at is null
    and (
      n.created_at < now() - interval '72 hours'
      or u.email_confirmed_at is null
      or exists (
        select 1 from public.user_suspensions s where s.user_id = u.id
      )
      or n.kind = 'kudo_received'
      or (n.kind = 'connection_request' and coalesce(pref.email_connection_requests, true) = false)
      or (n.kind = 'connection_accepted' and coalesce(pref.email_connection_accepted, true) = false)
      or (n.kind = 'new_matching_group' and coalesce(pref.email_matching_groups, true) = false)
      or (n.kind in ('session_created', 'session_rsvp', 'group_approved') and coalesce(pref.email_group_sessions, true) = false)
      or (n.kind = 'message' and (
        coalesce(pref.email_direct_messages, true) = false
        or exists (
          select 1
          from public.notifications prev
          where prev.user_id = n.user_id
            and prev.kind = 'message'
            and prev.actor_id is not distinct from n.actor_id
            and prev.email_sent_at is not null
            and prev.email_error is null
            and prev.email_sent_at > now() - interval '6 hours'
        )
      ))
    );

  return query
  with picked as (
    select n.id
    from public.notifications n
    join auth.users u on u.id = n.user_id
    where n.email_sent_at is null
      and u.email is not null
      and btrim(u.email) <> ''
      and u.email_confirmed_at is not null
      and not exists (
        select 1 from public.user_suspensions s where s.user_id = u.id
      )
      and n.kind in (
        'connection_request',
        'connection_accepted',
        'new_matching_group',
        'session_created',
        'session_rsvp',
        'group_approved',
        'message'
      )
    order by n.created_at asc
    limit safe_limit
    for update of n skip locked
  ),
  claimed as (
    update public.notifications n
    set email_sent_at = now(),
        email_error = 'sending'
    from picked
    where n.id = picked.id
    returning n.*
  )
  select
    c.id as notification_id,
    c.user_id,
    u.email::text as recipient_email,
    coalesce(p.display_name, '')::text as recipient_name,
    coalesce(p.languages, array[]::text[]) as recipient_languages,
    c.kind,
    c.title,
    c.body,
    c.href,
    c.metadata,
    c.created_at
  from claimed c
  join auth.users u on u.id = c.user_id
  left join public.profiles p on p.id = c.user_id
  order by c.created_at asc;
end;
$$;

revoke all on function public.claim_pending_email_notifications(integer) from public, anon, authenticated;
grant execute on function public.claim_pending_email_notifications(integer) to service_role;
