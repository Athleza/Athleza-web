-- Require explicit user opt-in before exposing approximate coordinates on the Discover map.

alter table public.profiles
  add column if not exists show_on_map boolean not null default false;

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
