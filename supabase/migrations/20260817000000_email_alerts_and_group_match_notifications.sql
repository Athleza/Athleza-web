-- Email alert preferences, matching-group notifications, and idempotent email dispatch queue.

-- 1. Extend public.notifications for matching-group alerts and email delivery tracking.
alter table public.notifications
  drop constraint if exists notifications_kind_check;

alter table public.notifications
  add constraint notifications_kind_check check (
    kind in (
      'message',
      'connection_request',
      'connection_accepted',
      'group_approved',
      'session_created',
      'session_rsvp',
      'kudo_received',
      'new_matching_group'
    )
  );

alter table public.notifications
  add column if not exists email_sent_at timestamptz,
  add column if not exists email_error text;

create index if not exists notifications_pending_email_idx
  on public.notifications (created_at asc)
  where email_sent_at is null;

-- 2. Per-user GDPR-friendly email alert preferences (all key retention alerts on by default).
create table if not exists public.email_alert_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email_connection_requests boolean not null default true,
  email_connection_accepted boolean not null default true,
  email_matching_groups boolean not null default true,
  email_group_sessions boolean not null default true,
  email_direct_messages boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.email_alert_preferences enable row level security;
revoke all on table public.email_alert_preferences from public, anon, authenticated;
grant select, insert, update on table public.email_alert_preferences to authenticated;

drop policy if exists "users read own email alert preferences" on public.email_alert_preferences;
create policy "users read own email alert preferences"
on public.email_alert_preferences for select to authenticated
using (
  not public.is_current_user_suspended()
  and auth.uid() = user_id
);

drop policy if exists "users insert own email alert preferences" on public.email_alert_preferences;
create policy "users insert own email alert preferences"
on public.email_alert_preferences for insert to authenticated
with check (
  not public.is_current_user_suspended()
  and auth.uid() = user_id
);

drop policy if exists "users update own email alert preferences" on public.email_alert_preferences;
create policy "users update own email alert preferences"
on public.email_alert_preferences for update to authenticated
using (
  not public.is_current_user_suspended()
  and auth.uid() = user_id
)
with check (
  not public.is_current_user_suspended()
  and auth.uid() = user_id
);

-- 3. Notify matching local or favorite-sport athletes when a new public group is created.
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
    where p.id <> new.owner_id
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

drop trigger if exists notify_on_public_group_created on public.groups;
create trigger notify_on_public_group_created
after insert on public.groups
for each row execute function moderation_private.notify_new_public_group();

-- 4. Server-only RPC to claim pending notifications eligible for email delivery
--    (enforces per-user preferences and 6h anti-spam cooldown for direct messages).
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
  -- First mark opted-out, non-emailable (kudo_received), or stale (>72h) rows as skipped
  -- so the pending index stays small and fast.
  update public.notifications n
  set
    email_sent_at = now(),
    email_error = case
      when n.created_at < now() - interval '72 hours' then 'skipped_stale'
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

create or replace function public.mark_notification_email_result(
  target_id uuid,
  sent_ok boolean,
  err_text text default null
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if sent_ok then
    update public.notifications
    set email_sent_at = now(),
        email_error = null
    where id = target_id;
  else
    -- Reset email_sent_at to null only when provider is unconfigured/transient so retry is possible.
    update public.notifications
    set email_sent_at = case when coalesce(err_text, '') = 'provider_unconfigured' then null else now() end,
        email_error = left(coalesce(err_text, 'send_failed'), 240)
    where id = target_id;
  end if;
end;
$$;

revoke all on function public.mark_notification_email_result(uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.mark_notification_email_result(uuid, boolean, text) to service_role;
