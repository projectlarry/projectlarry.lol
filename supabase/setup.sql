create table if not exists public.projects (
  id text primary key,
  title text not null,
  year text default '2026',
  image text default '',
  video text,
  position integer not null default 0
);

create table if not exists public.site_content (
  id integer primary key check (id = 1),
  data jsonb not null default '{}'::jsonb
);

alter table public.projects enable row level security;
alter table public.site_content enable row level security;

drop policy if exists "Public read projects" on public.projects;
create policy "Public read projects"
on public.projects for select using (true);

drop policy if exists "Admin manage projects" on public.projects;
create policy "Admin manage projects"
on public.projects for all to authenticated
using (true) with check (true);

drop policy if exists "Public read site content" on public.site_content;
create policy "Public read site content"
on public.site_content for select using (true);

drop policy if exists "Admin manage site content" on public.site_content;
create policy "Admin manage site content"
on public.site_content for all to authenticated
using (true) with check (true);

insert into storage.buckets (id, name, public)
values ('portfolio-assets', 'portfolio-assets', true)
on conflict (id) do nothing;

drop policy if exists "Public view portfolio assets" on storage.objects;
create policy "Public view portfolio assets"
on storage.objects for select
using (bucket_id = 'portfolio-assets');

drop policy if exists "Authenticated upload portfolio assets" on storage.objects;
create policy "Authenticated upload portfolio assets"
on storage.objects for insert to authenticated
with check (bucket_id = 'portfolio-assets');

drop policy if exists "Authenticated update portfolio assets" on storage.objects;
create policy "Authenticated update portfolio assets"
on storage.objects for update to authenticated
using (bucket_id = 'portfolio-assets');

drop policy if exists "Authenticated delete portfolio assets" on storage.objects;
create policy "Authenticated delete portfolio assets"
on storage.objects for delete to authenticated
using (bucket_id = 'portfolio-assets');

-- View counts per project
create table if not exists public.project_views (
  project_id text primary key,
  views bigint not null default 0
);
alter table public.project_views enable row level security;

drop policy if exists "Admin read views" on public.project_views;
create policy "Admin read views"
on public.project_views for select to authenticated using (true);

create or replace function public.increment_project_view(p_id text)
returns void language sql security definer set search_path = public as $$
  insert into project_views (project_id, views)
  select id, 1 from projects where id = p_id
  on conflict (project_id) do update set views = project_views.views + 1;
$$;
grant execute on function public.increment_project_view(text) to anon, authenticated;
