-- Run once in Supabase: SQL Editor > New query > paste > Run
create table if not exists public.progress (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.progress enable row level security;
create policy "stav read"   on public.progress for select to anon using (id = 'stav');
create policy "stav insert" on public.progress for insert to anon with check (id = 'stav');
create policy "stav update" on public.progress for update to anon using (id = 'stav') with check (id = 'stav');
