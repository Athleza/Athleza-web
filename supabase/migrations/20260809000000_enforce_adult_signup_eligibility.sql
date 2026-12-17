-- Enforce the 18+ eligibility rule at the database boundary. Browser metadata
-- is treated only as an input value: it is parsed and checked here before an
-- Auth user is created, and again before a profile can be created or re-dated.
create function moderation_private.assert_adult_birth_date(birth_date_value text)
returns date
language plpgsql
security definer
set search_path = ''
as $$
declare
  parsed_birth_date date;
begin
  if birth_date_value is null
    or birth_date_value !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
    raise exception using
      errcode = '22023',
      message = 'A valid date of birth is required';
  end if;

  begin
    parsed_birth_date := birth_date_value::date;
  exception when others then
    raise exception using
      errcode = '22023',
      message = 'A valid date of birth is required';
  end;

  if parsed_birth_date > (current_date - interval '18 years')::date then
    raise exception using
      errcode = '22023',
      message = 'You must be at least 18 years old';
  end if;

  return parsed_birth_date;
end;
$$;

revoke all on function moderation_private.assert_adult_birth_date(text) from public, anon, authenticated;

create function moderation_private.enforce_auth_signup_age()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform moderation_private.assert_adult_birth_date(
    (coalesce(new.raw_user_meta_data, '{}'::jsonb) ->> 'birth_date')
  );
  return new;
end;
$$;

revoke all on function moderation_private.enforce_auth_signup_age() from public, anon, authenticated;

create trigger enforce_auth_signup_age
before insert on auth.users
for each row execute function moderation_private.enforce_auth_signup_age();

create function moderation_private.enforce_profile_age()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform moderation_private.assert_adult_birth_date(new.birth_date::text);
  return new;
end;
$$;

revoke all on function moderation_private.enforce_profile_age() from public, anon, authenticated;

create trigger enforce_profile_age
before insert or update of birth_date on public.profiles
for each row execute function moderation_private.enforce_profile_age();

-- Existing legacy rows are left intact, but no missing or under-18 DOB can be
-- exposed through public profile discovery while the account is corrected.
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
  profile.looking_for
from public.profiles as profile
where auth.uid() is not null
  and profile.profile_visibility = 'public'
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

create or replace function public.list_eligible_connection_profile_ids()
returns table(id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select profile.id
  from public.profiles as profile
  where auth.uid() is not null
    and profile.id <> auth.uid()
    and profile.profile_visibility = 'public'
    and profile.birth_date <= (current_date - interval '18 years')::date
    and not exists (
      select 1
      from public.user_suspensions
      where user_id = profile.id
    )
    and not exists (
      select 1
      from public.user_blocks
      where (blocker_id = auth.uid() and blocked_id = profile.id)
         or (blocker_id = profile.id and blocked_id = auth.uid())
    )
$$;

revoke all on function public.list_eligible_connection_profile_ids() from public, anon;
grant execute on function public.list_eligible_connection_profile_ids() to authenticated;
