-- Pulse · режим технических работ
-- Примените файл через Supabase CLI (`supabase db push`) или в SQL Editor
-- после миграции 20261027000000_admin_and_changelog.sql.
--
-- Пока maintenance_mode = true, сайт доступен только профилям с is_admin = true.
-- Всем остальным показывается экран «Сейчас идут технические работы».

create table if not exists public.app_settings (
  id boolean primary key default true,
  maintenance_mode boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null,
  constraint app_settings_singleton check (id)
);

insert into public.app_settings (id, maintenance_mode)
values (true, false)
on conflict (id) do nothing;

alter table public.app_settings enable row level security;

drop policy if exists "App settings are publicly readable" on public.app_settings;
create policy "App settings are publicly readable"
  on public.app_settings for select
  using (true);

drop policy if exists "Admins can create app settings" on public.app_settings;
create policy "Admins can create app settings"
  on public.app_settings for insert to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update app settings" on public.app_settings;
create policy "Admins can update app settings"
  on public.app_settings for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.app_settings to anon, authenticated;
grant insert, update on public.app_settings to authenticated;
