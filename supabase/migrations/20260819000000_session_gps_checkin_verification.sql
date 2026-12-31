-- Privacy-safe GPS on-site check-in verification for sport sessions.
-- Stores ONLY public venue coordinates on sport_sessions and a boolean/timestamp
-- verification status on session_rsvps (NEVER stores user GPS coordinates).

alter table public.sport_sessions
  add column if not exists venue_lat double precision check (venue_lat is null or venue_lat between -90 and 90),
  add column if not exists venue_lng double precision check (venue_lng is null or venue_lng between -180 and 180);

alter table public.session_rsvps
  add column if not exists checked_in_at timestamptz,
  add column if not exists checkin_verified_level text check (
    checkin_verified_level is null or checkin_verified_level in ('venue', 'city')
  );

create index if not exists session_rsvps_checked_in_idx
  on public.session_rsvps (user_id, checked_in_at desc)
  where checked_in_at is not null;

-- Host-only RPC to attach public meeting-spot coordinates to a session.
create or replace function public.set_session_venue_coords(
  target_session_id uuid,
  lat double precision,
  lng double precision
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if public.is_current_user_suspended() then
    raise exception 'Account suspended' using errcode = '42501';
  end if;

  if lat is null or lng is null or lat < -90 or lat > 90 or lng < -180 or lng > 180 then
    raise exception 'Invalid venue coordinates' using errcode = '22023';
  end if;

  update public.sport_sessions
  set venue_lat = lat,
      venue_lng = lng,
      updated_at = now()
  where id = target_session_id
    and host_id = auth.uid();
end;
$$;

revoke all on function public.set_session_venue_coords(uuid, double precision, double precision) from public, anon;
grant execute on function public.set_session_venue_coords(uuid, double precision, double precision) to authenticated;

-- Server-only RPC called strictly by POST /api/sessions/checkin AFTER Haversine distance
-- and time-window verification succeed. Clients cannot forge checked_in_at directly.
create or replace function public.verify_session_checkin(
  target_session_id uuid,
  target_user_id uuid,
  verified_level text
)
returns timestamptz
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  recorded_at timestamptz := now();
begin
  if verified_level not in ('venue', 'city') then
    raise exception 'Invalid verification level' using errcode = '22023';
  end if;

  update public.session_rsvps
  set checked_in_at = coalesce(checked_in_at, recorded_at),
      checkin_verified_level = coalesce(checkin_verified_level, verified_level),
      updated_at = now()
  where session_id = target_session_id
    and user_id = target_user_id
    and status = 'going'
  returning checked_in_at into recorded_at;

  if recorded_at is null then
    raise exception 'Confirmed Going RSVP required for check-in' using errcode = '42501';
  end if;

  return recorded_at;
end;
$$;

revoke all on function public.verify_session_checkin(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.verify_session_checkin(uuid, uuid, text) to service_role;

-- Backfill accurate public venue coordinates for the 5 Toulouse launch sessions.
update public.sport_sessions
set venue_lat = 43.5978, venue_lng = 1.4384
where venue_lat is null and lower(location_label) like '%prairie des filtres%';

update public.sport_sessions
set venue_lat = 43.6119, venue_lng = 1.3519
where venue_lat is null and lower(location_label) like '%4padel%';

update public.sport_sessions
set venue_lat = 43.5972, venue_lng = 1.4545
where venue_lat is null and lower(location_label) like '%port saint-sauveur%';

update public.sport_sessions
set venue_lat = 43.6063, venue_lng = 1.4488
where venue_lat is null and lower(location_label) like '%léo lagrange%';

update public.sport_sessions
set venue_lat = 43.6214, venue_lng = 1.4092
where venue_lat is null and lower(location_label) like '%urbansoccer%';
