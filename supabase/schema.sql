-- Run this in the Supabase SQL Editor after creating the project.

create table if not exists public.survey_owners (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table if not exists public.survey_answers (
  id uuid primary key default gen_random_uuid(),
  respondent_id uuid not null,
  day integer not null check (day between 1 and 20),
  question_id text not null,
  answer jsonb not null,
  created_at timestamptz not null default now(),
  constraint survey_answers_one_per_day unique (respondent_id, day),
  constraint survey_answers_question_matches_day
    check (question_id = 'survey-day-' || day::text),
  constraint survey_answers_answer_shape
    check (
      jsonb_typeof(answer) in ('string', 'number', 'array')
      and (
        jsonb_typeof(answer) <> 'array'
        or jsonb_array_length(answer) between 1 and 3
      )
    )
);

alter table public.survey_owners enable row level security;
alter table public.survey_answers enable row level security;

revoke all on public.survey_owners from anon, authenticated;
revoke all on public.survey_answers from anon, authenticated;
revoke all on public.survey_owners from public;
revoke all on public.survey_answers from public;
grant select on public.survey_owners to authenticated;
grant select, insert on public.survey_answers to anon;
grant select on public.survey_answers to authenticated;

drop policy if exists "Owners can see their owner record" on public.survey_owners;
create policy "Owners can see their owner record"
  on public.survey_owners
  for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Anonymous participants can submit answers" on public.survey_answers;
create policy "Anonymous participants can submit answers"
  on public.survey_answers
  for insert
  to anon
  with check (
    day between 1 and 20
    and question_id = 'survey-day-' || day::text
  );

drop policy if exists "Only configured owners can view answers" on public.survey_answers;
create policy "Only configured owners can view answers"
  on public.survey_answers
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.survey_owners
      where user_id = (select auth.uid())
    )
  );

-- After creating the owner's account in Supabase Auth, replace the address
-- below and run this once to grant that account access to the answer dashboard.
-- insert into public.survey_owners (user_id)
-- select id from auth.users where email = 'YOUR_OWNER_EMAIL'
-- on conflict do nothing;
