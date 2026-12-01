create table if not exists public.paattu_state (
  space text primary key check (char_length(space) between 32 and 80),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  synced_at timestamptz not null default now()
);

alter table public.paattu_state enable row level security;
revoke all on public.paattu_state from anon, authenticated;

create or replace function public.paattu_get(p_space text)
returns table (data jsonb, updated_at timestamptz)
language sql security definer set search_path = '' stable as $$
  select s.data, s.updated_at from public.paattu_state s
  where s.space = p_space and char_length(p_space) >= 32;
$$;

create or replace function public.paattu_put(p_space text, p_data jsonb, p_updated timestamptz)
returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare cur timestamptz;
begin
  if char_length(p_space) < 32 or char_length(p_space) > 80 then raise exception 'bad space'; end if;
  if pg_column_size(p_data) > 262144 then raise exception 'too large'; end if;
  select s.updated_at into cur from public.paattu_state s where s.space = p_space;
  if cur is not null and cur >= p_updated then return cur; end if;
  insert into public.paattu_state as s (space, data, updated_at, synced_at)
  values (p_space, p_data, p_updated, now())
  on conflict (space) do update set data = excluded.data, updated_at = excluded.updated_at, synced_at = now();
  return p_updated;
end $$;

revoke all on function public.paattu_get(text) from public;
revoke all on function public.paattu_put(text, jsonb, timestamptz) from public;
grant execute on function public.paattu_get(text) to anon;
grant execute on function public.paattu_put(text, jsonb, timestamptz) to anon;
