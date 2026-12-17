-- Suspend active sessions at every user-initiated write boundary. This complements
-- the launch-safety insert trigger, which intentionally continues to enforce its
-- ownership, blocking, and rate-limit rules.
create function public.is_current_user_suspended()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and exists (
      select 1
      from public.user_suspensions
      where user_id = auth.uid()
    )
$$;

revoke all on function public.is_current_user_suspended() from public, anon;
grant execute on function public.is_current_user_suspended() to authenticated;

create function moderation_private.enforce_suspension_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Service-role moderation and server-side account cleanup have no caller UUID.
  -- Authenticated requests retain auth.uid() even when the session pre-dates a
  -- suspension, so they cannot bypass this guard with an existing token.
  if public.is_current_user_suspended() then
    raise exception using errcode = '42501', message = 'Account suspended';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function moderation_private.enforce_suspension_write() from public, anon, authenticated;

create trigger suspension_write_profiles
before insert or update or delete on public.profiles
for each row execute function moderation_private.enforce_suspension_write();

create trigger suspension_write_user_sports
before insert or update or delete on public.user_sports
for each row execute function moderation_private.enforce_suspension_write();

create trigger suspension_write_user_availability
before insert or update or delete on public.user_availability
for each row execute function moderation_private.enforce_suspension_write();

create trigger suspension_write_connections
before insert or update or delete on public.connections
for each row execute function moderation_private.enforce_suspension_write();

create trigger suspension_write_conversations
before insert or update or delete on public.conversations
for each row execute function moderation_private.enforce_suspension_write();

create trigger suspension_write_conversation_members
before insert or update or delete on public.conversation_members
for each row execute function moderation_private.enforce_suspension_write();

create trigger suspension_write_messages
before insert or update or delete on public.messages
for each row execute function moderation_private.enforce_suspension_write();

create trigger suspension_write_message_reads
before insert or update or delete on public.message_reads
for each row execute function moderation_private.enforce_suspension_write();

create trigger suspension_write_groups
before insert or update or delete on public.groups
for each row execute function moderation_private.enforce_suspension_write();

create trigger suspension_write_group_members
before insert or update or delete on public.group_members
for each row execute function moderation_private.enforce_suspension_write();

create trigger suspension_write_group_posts
before insert or update or delete on public.group_posts
for each row execute function moderation_private.enforce_suspension_write();

create trigger suspension_write_group_post_comments
before insert or update or delete on public.group_post_comments
for each row execute function moderation_private.enforce_suspension_write();

create trigger suspension_write_group_post_likes
before insert or update or delete on public.group_post_likes
for each row execute function moderation_private.enforce_suspension_write();

create trigger suspension_write_group_comment_likes
before insert or update or delete on public.group_comment_likes
for each row execute function moderation_private.enforce_suspension_write();

create trigger suspension_write_user_blocks
before insert or update or delete on public.user_blocks
for each row execute function moderation_private.enforce_suspension_write();

create trigger suspension_write_reports
before insert or update or delete on public.reports
for each row execute function moderation_private.enforce_suspension_write();

-- Storage has its own RLS surface. Restrictive policies preserve all existing
-- bucket/path authorization rules while denying mutations from suspended sessions.
create policy "suspended users cannot insert storage objects"
on storage.objects
as restrictive
for insert
to authenticated
with check (not public.is_current_user_suspended());

create policy "suspended users cannot update storage objects"
on storage.objects
as restrictive
for update
to authenticated
using (not public.is_current_user_suspended())
with check (not public.is_current_user_suspended());

create policy "suspended users cannot delete storage objects"
on storage.objects
as restrictive
for delete
to authenticated
using (not public.is_current_user_suspended());
