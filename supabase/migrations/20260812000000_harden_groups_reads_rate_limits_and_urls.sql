-- Close remaining database-layer attack vectors:
-- 1. Restrict group updates to owners only (admins cannot alter group privacy).
-- 2. Add database rate limits for group posts, comments, likes, joins, and blocks.
-- 3. Validate avatar/cover storage URLs on profiles and groups at write time.
-- 4. Block suspended sessions on read policies and read RPCs.

drop policy if exists "managers update groups" on public.groups;
create policy "owners update groups"
on public.groups
for update
to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

create function moderation_private.enforce_group_and_block_safety()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_current_user_suspended() then
    raise exception using errcode = '42501', message = 'Account suspended';
  end if;

  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Caller ownership required';
  end if;

  if tg_table_name = 'group_posts' then
    if new.author_id is distinct from auth.uid() then
      raise exception using errcode = '42501', message = 'Caller ownership required';
    end if;
    perform moderation_private.consume_limit(auth.uid(), 'group_post', 30, 3600);
  elsif tg_table_name = 'group_post_comments' then
    if new.author_id is distinct from auth.uid() then
      raise exception using errcode = '42501', message = 'Caller ownership required';
    end if;
    perform moderation_private.consume_limit(auth.uid(), 'group_comment', 60, 3600);
  elsif tg_table_name in ('group_post_likes', 'group_comment_likes') then
    if new.user_id is distinct from auth.uid() then
      raise exception using errcode = '42501', message = 'Caller ownership required';
    end if;
    perform moderation_private.consume_limit(auth.uid(), 'group_like', 120, 3600);
  elsif tg_table_name = 'user_blocks' then
    if new.blocker_id is distinct from auth.uid() then
      raise exception using errcode = '42501', message = 'Caller ownership required';
    end if;
    perform moderation_private.consume_limit(auth.uid(), 'block', 30, 3600);
  end if;

  return new;
end;
$$;

revoke all on function moderation_private.enforce_group_and_block_safety() from public, anon, authenticated;

create trigger launch_safety_group_posts
before insert on public.group_posts
for each row execute function moderation_private.enforce_group_and_block_safety();

create trigger launch_safety_group_post_comments
before insert on public.group_post_comments
for each row execute function moderation_private.enforce_group_and_block_safety();

create trigger launch_safety_group_post_likes
before insert on public.group_post_likes
for each row execute function moderation_private.enforce_group_and_block_safety();

create trigger launch_safety_group_comment_likes
before insert on public.group_comment_likes
for each row execute function moderation_private.enforce_group_and_block_safety();

create trigger launch_safety_user_blocks
before insert on public.user_blocks
for each row execute function moderation_private.enforce_group_and_block_safety();

create or replace function public.join_group(target_group uuid)
returns public.group_members
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  target_privacy public.group_privacy;
  existing public.group_members;
  result public.group_members;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if public.is_current_user_suspended() then
    raise exception using errcode = '42501', message = 'Account suspended';
  end if;

  perform moderation_private.consume_limit(auth.uid(), 'group_join', 20, 3600);

  select privacy into target_privacy
  from public.groups
  where id = target_group;

  if not found then
    raise exception 'Group not found';
  end if;

  select * into existing
  from public.group_members
  where group_id = target_group
    and user_id = auth.uid();

  if existing.status = 'banned' then
    raise exception 'You cannot join this group' using errcode = '42501';
  end if;

  insert into public.group_members(group_id, user_id, role, status)
  values (
    target_group,
    auth.uid(),
    'member'::public.group_role,
    case
      when target_privacy = 'public' then 'active'::public.group_membership_status
      else 'pending'::public.group_membership_status
    end
  )
  on conflict (group_id, user_id) do update set
    status = case
      when group_members.status = 'banned' then group_members.status
      else excluded.status
    end,
    role = case
      when group_members.role = 'owner' then group_members.role
      else 'member'::public.group_role
    end,
    joined_at = case
      when excluded.status = 'active' then now()
      else group_members.joined_at
    end
  returning * into result;

  return result;
end
$$;

revoke all on function public.join_group(uuid) from public, anon;
grant execute on function public.join_group(uuid) to authenticated;

create function moderation_private.assert_safe_storage_url(url_value text, expected_bucket text)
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

create function moderation_private.validate_profile_avatar_url()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.avatar_url is distinct from old.avatar_url then
    perform moderation_private.assert_safe_storage_url(new.avatar_url, 'avatars');
  end if;
  return new;
end;
$$;

revoke all on function moderation_private.validate_profile_avatar_url() from public, anon, authenticated;

create trigger validate_profile_avatar_url
before insert or update of avatar_url on public.profiles
for each row execute function moderation_private.validate_profile_avatar_url();

create function moderation_private.validate_group_media_urls()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.avatar_url is distinct from old.avatar_url then
    perform moderation_private.assert_safe_storage_url(new.avatar_url, 'group-avatars');
  end if;
  if tg_op = 'INSERT' or new.cover_image_url is distinct from old.cover_image_url then
    perform moderation_private.assert_safe_storage_url(new.cover_image_url, 'group-covers');
  end if;
  return new;
end;
$$;

revoke all on function moderation_private.validate_group_media_urls() from public, anon, authenticated;

create trigger validate_group_media_urls
before insert or update of avatar_url, cover_image_url on public.groups
for each row execute function moderation_private.validate_group_media_urls();

-- Block suspended sessions on directory, messaging, and group reads.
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
  and not public.is_current_user_suspended()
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
    and not public.is_current_user_suspended()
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
    and not public.is_current_user_suspended()
  order by conversation.last_message_at desc nulls last, conversation.created_at desc;
$$;

create or replace function public.get_unread_message_count()
returns bigint
language sql
stable
security invoker
set search_path = ''
as $$
  select count(*)::bigint
  from public.messages as message
  join public.conversations as conversation on conversation.id = message.conversation_id
  where message.sender_id <> auth.uid()
    and message.deleted_at is null
    and not public.is_current_user_suspended()
    and auth.uid() in (conversation.participant_low, conversation.participant_high)
    and not exists (
      select 1
      from public.message_reads as message_read
      where message_read.message_id = message.id
        and message_read.user_id = auth.uid()
    );
$$;

create or replace function public.discover_groups(
  group_mode text default 'discover',
  search_query text default null,
  sport_filter text default null,
  city_filter text default null,
  country_filter text default null,
  privacy_filter public.group_privacy default null,
  sort_order text default 'active',
  page_limit integer default 18,
  page_offset integer default 0
) returns setof public.groups
language plpgsql stable security definer set search_path = public as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if public.is_current_user_suspended() then
    raise exception 'Account suspended' using errcode = '42501';
  end if;
  if group_mode not in ('discover', 'mine', 'pending') then
    raise exception 'Invalid group mode';
  end if;
  if sort_order not in ('active', 'members', 'newest') then
    raise exception 'Invalid sort order';
  end if;

  return query
  select g.*
  from groups g
  where
    (nullif(btrim(search_query), '') is null
      or g.name ilike '%' || btrim(search_query) || '%'
      or g.description ilike '%' || btrim(search_query) || '%')
    and (nullif(btrim(sport_filter), '') is null or g.sport = btrim(sport_filter))
    and (nullif(btrim(city_filter), '') is null or g.city ilike '%' || btrim(city_filter) || '%')
    and (nullif(btrim(country_filter), '') is null or g.country ilike '%' || btrim(country_filter) || '%')
    and (privacy_filter is null or g.privacy = privacy_filter)
    and (
      group_mode = 'discover'
      or exists (
        select 1
        from group_members gm
        where gm.group_id = g.id
          and gm.user_id = (select auth.uid())
          and gm.status = case
            when group_mode = 'mine' then 'active'::group_membership_status
            else 'pending'::group_membership_status
          end
      )
    )
  order by
    case when sort_order = 'active' then g.last_activity_at end desc nulls last,
    case when sort_order = 'members' then g.member_count end desc nulls last,
    case when sort_order = 'newest' then g.created_at end desc nulls last,
    g.id
  limit least(greatest(page_limit, 1), 50)
  offset greatest(page_offset, 0);
end $$;

drop policy if exists "visible groups" on public.groups;
create policy "visible groups"
on public.groups for select to authenticated
using (auth.uid() is not null and not public.is_current_user_suspended());

drop policy if exists "visible memberships" on public.group_members;
create policy "visible memberships"
on public.group_members for select to authenticated
using (
  not public.is_current_user_suspended()
  and (
    user_id = auth.uid()
    or can_manage_group(group_id)
    or (
      status = 'active'
      and exists (
        select 1 from public.groups g
        where g.id = group_id
          and (g.privacy = 'public' or is_active_group_member(g.id))
      )
    )
  )
);

drop policy if exists "visible group posts" on public.group_posts;
create policy "visible group posts"
on public.group_posts for select to authenticated
using (
  not public.is_current_user_suspended()
  and exists (
    select 1 from public.groups g
    where g.id = group_id
      and (g.privacy = 'public' or is_active_group_member(g.id))
  )
);

drop policy if exists "visible comments" on public.group_post_comments;
create policy "visible comments"
on public.group_post_comments for select to authenticated
using (
  not public.is_current_user_suspended()
  and exists (
    select 1 from public.group_posts p
    join public.groups g on g.id = p.group_id
    where p.id = post_id
      and (g.privacy = 'public' or is_active_group_member(g.id))
  )
);

drop policy if exists "visible post likes" on public.group_post_likes;
create policy "visible post likes"
on public.group_post_likes for select to authenticated
using (
  not public.is_current_user_suspended()
  and exists (
    select 1 from public.group_posts p
    join public.groups g on g.id = p.group_id
    where p.id = post_id
      and (g.privacy = 'public' or is_active_group_member(g.id))
  )
);

drop policy if exists "visible comment likes" on public.group_comment_likes;
create policy "visible comment likes"
on public.group_comment_likes for select to authenticated
using (
  not public.is_current_user_suspended()
  and exists (
    select 1 from public.group_post_comments c
    join public.group_posts p on p.id = c.post_id
    join public.groups g on g.id = p.group_id
    where c.id = comment_id
      and (g.privacy = 'public' or is_active_group_member(g.id))
  )
);

drop policy if exists "participants view direct conversations" on public.conversations;
create policy "participants view direct conversations"
on public.conversations for select to authenticated
using (
  not public.is_current_user_suspended()
  and auth.uid() in (participant_low, participant_high)
);

drop policy if exists "participants view direct members" on public.conversation_members;
create policy "participants view direct members"
on public.conversation_members for select to authenticated
using (
  not public.is_current_user_suspended()
  and exists (
    select 1 from public.conversations
    where id = conversation_members.conversation_id
      and auth.uid() in (participant_low, participant_high)
  )
);

drop policy if exists "participants view direct messages" on public.messages;
create policy "participants view direct messages"
on public.messages for select to authenticated
using (
  not public.is_current_user_suspended()
  and exists (
    select 1 from public.conversations
    where id = messages.conversation_id
      and auth.uid() in (participant_low, participant_high)
  )
);

drop policy if exists "participants view direct message reads" on public.message_reads;
create policy "participants view direct message reads"
on public.message_reads for select to authenticated
using (
  not public.is_current_user_suspended()
  and exists (
    select 1
    from public.messages
    join public.conversations on conversations.id = messages.conversation_id
    where messages.id = message_reads.message_id
      and auth.uid() in (conversations.participant_low, conversations.participant_high)
  )
);
