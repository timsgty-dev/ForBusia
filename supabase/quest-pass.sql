-- Прогресс квеста в облаке: вход по секретной фразе, см. README, «Пропуск».
-- Выполнить один раз в Supabase → SQL Editor. Повторный запуск ничего не портит.
-- Каждый видит только свои строки. Изменить или стереть сохранённое из приложения нельзя.

create table if not exists public.quest_saves (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  -- отпечаток прогресса: по нему видно, менялось ли что-нибудь
  mark text not null,
  -- прогресс, от которого отказались при выборе: хранится, но новым не считается
  aside boolean not null default false,
  data jsonb not null
);
create index if not exists quest_saves_newest on public.quest_saves (user_id, id desc);

create table if not exists public.quest_photos (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (length(id) <= 100),
  picture text not null check (picture like 'data:image/%' and length(picture) < 4000000),
  primary key (user_id, id)
);

alter table public.quest_saves enable row level security;
alter table public.quest_photos enable row level security;

revoke all on public.quest_saves, public.quest_photos from public, anon, authenticated;
grant select on public.quest_saves to authenticated;
grant select, insert on public.quest_photos to authenticated;

drop policy if exists "Own saves" on public.quest_saves;
create policy "Own saves" on public.quest_saves
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "Own photos" on public.quest_photos;
create policy "Own photos" on public.quest_photos
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "Add own photos" on public.quest_photos;
create policy "Add own photos" on public.quest_photos
  for insert to authenticated with check (user_id = (select auth.uid()));

-- Новое сохранение. p_base — то, после которого оно сделано: если в облаке уже есть
-- более новое (с другого устройства), ничего не пишет и возвращает null.
-- Хранятся последние 30 и последнее за каждый день.
create or replace function public.quest_save(
  p_base bigint, p_mark text, p_data jsonb, p_aside boolean default false
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  newest bigint;
  saved bigint;
begin
  if me is null then raise exception 'not signed in'; end if;
  if jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 5000000 then
    raise exception 'bad save';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));

  select max(id) into newest from public.quest_saves where user_id = me and not aside;
  if not p_aside and newest is distinct from p_base then return null; end if;

  insert into public.quest_saves (user_id, mark, aside, data)
    values (me, p_mark, p_aside, p_data) returning id into saved;

  delete from public.quest_saves s
    where s.user_id = me and not s.aside
      and s.id not in (
        select r.id from public.quest_saves r
        where r.user_id = me and not r.aside order by r.id desc limit 30)
      and s.id not in (
        select max(d.id) from public.quest_saves d
        where d.user_id = me and not d.aside
        group by (d.created_at at time zone 'Europe/Warsaw')::date);
  return saved;
end $$;

revoke all on function public.quest_save(bigint, text, jsonb, boolean) from public, anon;
grant execute on function public.quest_save(bigint, text, jsonb, boolean) to authenticated;
