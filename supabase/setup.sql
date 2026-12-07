create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text default '',
  image text default '',
  position integer not null default 0,
  created_at timestamptz default now()
);

alter table public.projects enable row level security;

create policy "Public can view projects"
on public.projects for select
using (true);

create policy "Authenticated admins can insert projects"
on public.projects for insert
to authenticated
with check (true);

create policy "Authenticated admins can update projects"
on public.projects for update
to authenticated
using (true)
with check (true);

create policy "Authenticated admins can delete projects"
on public.projects for delete
to authenticated
using (true);
