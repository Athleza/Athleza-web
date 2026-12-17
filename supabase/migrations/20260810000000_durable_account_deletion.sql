-- Account deletion is durable before any destructive work begins. The row is
-- intentionally not foreign-keyed to auth.users so it survives Auth deletion.
create table public.account_deletion_requests (
  user_id uuid primary key,
  status text not null default 'requested'
    check (status in ('requested', 'auth_delete_started', 'auth_deleted', 'storage_cleanup_pending', 'completed')),
  requested_at timestamptz not null default now(),
  auth_delete_started_at timestamptz,
  auth_deleted_at timestamptz,
  auth_delete_attempts integer not null default 0 check (auth_delete_attempts >= 0),
  storage_attempts integer not null default 0 check (storage_attempts >= 0),
  last_error text,
  completed_at timestamptz,
  updated_at timestamptz not null default now()
);

create index account_deletion_requests_status_idx
  on public.account_deletion_requests (status, updated_at);

alter table public.account_deletion_requests enable row level security;
revoke all on table public.account_deletion_requests from public, anon, authenticated;
revoke all on table public.account_deletion_requests from service_role;
grant select, insert, update on table public.account_deletion_requests to service_role;

-- groups.owner_id was the only user-owned content FK that could prevent Auth
-- deletion. Auth deletion now cascades the group and its dependent content;
-- the durable request row remains to drive post-Auth Storage cleanup retries.
alter table public.groups
  drop constraint if exists groups_owner_id_fkey,
  add constraint groups_owner_id_fkey
    foreign key (owner_id) references auth.users(id) on delete cascade;
