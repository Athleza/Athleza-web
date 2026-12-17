-- Harden connection request lifecycle against status spoofing, receiver-side
-- tampering, and declined-request spam, and enforce MIME/size limits on the
-- public avatars bucket.

drop policy if exists "Users can send connection requests" on public.connections;
create policy "Users can send connection requests"
on public.connections
for insert
to authenticated
with check (
  auth.uid() = sender_id
  and receiver_id <> auth.uid()
  and status = 'pending'
  and exists (
    select 1
    from public.public_profiles as profile
    where profile.id = receiver_id
  )
);

drop policy if exists "Receiver can update connection requests" on public.connections;
create policy "Receiver can update connection requests"
on public.connections
for update
to authenticated
using (auth.uid() = receiver_id and status = 'pending')
with check (auth.uid() = receiver_id and status in ('accepted', 'declined'));

drop policy if exists "Participants can delete connections" on public.connections;
create policy "Participants can delete connections"
on public.connections
for delete
to authenticated
using (
  auth.uid() = receiver_id
  or (auth.uid() = sender_id and status <> 'declined')
);

create function moderation_private.guard_connection_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.id is distinct from old.id
    or new.sender_id is distinct from old.sender_id
    or new.receiver_id is distinct from old.receiver_id
    or new.created_at is distinct from old.created_at then
    raise exception using errcode = '42501', message = 'Connection participants cannot be changed';
  end if;

  if old.status <> 'pending' or new.status not in ('accepted', 'declined') then
    raise exception using errcode = '42501', message = 'Invalid connection status transition';
  end if;

  return new;
end;
$$;

revoke all on function moderation_private.guard_connection_update() from public, anon, authenticated;

drop trigger if exists guard_connection_update on public.connections;
create trigger guard_connection_update
before update on public.connections
for each row execute function moderation_private.guard_connection_update();

update storage.buckets
set
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'avatars';
