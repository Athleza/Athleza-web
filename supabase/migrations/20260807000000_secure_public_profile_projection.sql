-- Keep sensitive profile fields in the base table. Authenticated callers may
-- read only their own base row; all other profile display is through the
-- explicitly allow-listed directory view below.

drop policy if exists "Authenticated users can view public profiles" on public.profiles;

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
  profile.looking_for
from public.profiles as profile
where auth.uid() is not null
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

-- Public sports and availability follow the same safe-directory boundary.
drop policy if exists "Authenticated users can view sports of public profiles" on public.user_sports;
create policy "Authenticated users can view sports of visible profiles"
on public.user_sports for select to authenticated
using (
  auth.uid() = user_id
  or exists (
    select 1
    from public.public_profiles as profile
    where profile.id = user_sports.user_id
  )
);

drop policy if exists "Authenticated users can view availability of public profiles" on public.user_availability;
create policy "Authenticated users can view availability of visible profiles"
on public.user_availability for select to authenticated
using (
  auth.uid() = user_id
  or exists (
    select 1
    from public.public_profiles as profile
    where profile.id = user_availability.user_id
  )
);

-- Rooms display only the directory-safe participant projection. Keep the
-- conversation row even when its participant is private or blocked so existing
-- conversations remain accessible for continuity and evidence.
create or replace function public.list_direct_conversations()
returns table (
  id uuid,
  participant_id uuid,
  participant_name text,
  participant_avatar_url text,
  participant_city text,
  participant_country text,
  last_message_id uuid,
  last_message_sender_id uuid,
  last_message_content text,
  last_message_created_at timestamptz,
  unread_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    conversation.id,
    case
      when conversation.participant_low = auth.uid() then conversation.participant_high
      else conversation.participant_low
    end as participant_id,
    participant.display_name,
    participant.avatar_url,
    participant.city_name,
    participant.country_name,
    latest.id,
    latest.sender_id,
    case when latest.deleted_at is null then latest.content else 'Message deleted' end,
    latest.created_at,
    (
      select count(*)::bigint
      from public.messages as unread
      where unread.conversation_id = conversation.id
        and unread.sender_id <> auth.uid()
        and unread.deleted_at is null
        and not exists (
          select 1
          from public.message_reads as receipt
          where receipt.message_id = unread.id
            and receipt.user_id = auth.uid()
        )
    )
  from public.conversations as conversation
  left join public.public_profiles as participant
    on participant.id = case
      when conversation.participant_low = auth.uid() then conversation.participant_high
      else conversation.participant_low
    end
  left join lateral (
    select message.*
    from public.messages as message
    where message.conversation_id = conversation.id
    order by message.created_at desc, message.id desc
    limit 1
  ) as latest on true
  where auth.uid() in (conversation.participant_low, conversation.participant_high)
  order by conversation.last_message_at desc nulls last, conversation.created_at desc;
$$;
