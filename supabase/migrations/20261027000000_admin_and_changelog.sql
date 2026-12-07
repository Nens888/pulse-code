-- Pulse · администраторы и devblog
-- Примените файл через Supabase CLI (`supabase db push`) или в SQL Editor.
--
-- Галочка выдаётся в базе данных, например:
-- update public.profiles set is_admin = true where username = 'ваш_ник';

-- ─────────────────────────────────────────────
-- Галочка администратора
-- ─────────────────────────────────────────────

alter table public.profiles
  add column if not exists is_admin boolean not null default false;

-- Флаг нельзя выставить из приложения: менять его может только
-- database administrator (SQL Editor) или service_role.
create or replace function public.guard_profile_admin_flag()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (tg_op = 'INSERT' and new.is_admin)
     or (tg_op = 'UPDATE' and new.is_admin is distinct from old.is_admin) then
    if coalesce(auth.role(), '') in ('authenticated', 'anon') then
      raise exception 'is_admin can only be changed by the database administrator';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_guard_admin_flag on public.profiles;
create trigger profiles_guard_admin_flag
  before insert or update on public.profiles
  for each row execute function public.guard_profile_admin_flag();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select profiles.is_admin from public.profiles where profiles.id = auth.uid()),
    false
  );
$$;

-- ─────────────────────────────────────────────
-- Devblog «Что нового»
-- ─────────────────────────────────────────────

create table if not exists public.changelog_entries (
  id uuid primary key default gen_random_uuid(),
  version text not null,
  title text not null,
  summary text not null default '',
  changes jsonb not null default '[]'::jsonb,
  published_at timestamptz not null default now(),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint changelog_version_length check (char_length(version) between 1 and 24),
  constraint changelog_title_length check (char_length(title) between 1 and 140),
  constraint changelog_summary_length check (char_length(summary) <= 500),
  constraint changelog_changes_array check (jsonb_typeof(changes) = 'array')
);

create index if not exists changelog_entries_published_at_idx
  on public.changelog_entries (published_at desc);

alter table public.changelog_entries enable row level security;

drop policy if exists "Changelog is publicly readable" on public.changelog_entries;
create policy "Changelog is publicly readable"
  on public.changelog_entries for select
  using (true);

drop policy if exists "Admins can create changelog entries" on public.changelog_entries;
create policy "Admins can create changelog entries"
  on public.changelog_entries for insert to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update changelog entries" on public.changelog_entries;
create policy "Admins can update changelog entries"
  on public.changelog_entries for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete changelog entries" on public.changelog_entries;
create policy "Admins can delete changelog entries"
  on public.changelog_entries for delete to authenticated
  using (public.is_admin());

grant select on public.changelog_entries to authenticated;
grant insert, update, delete on public.changelog_entries to authenticated;

-- ─────────────────────────────────────────────
-- Первая запись devblog
-- ─────────────────────────────────────────────

insert into public.changelog_entries (version, title, summary, changes, published_at)
select
  '0.2.0',
  'Картинки без обрезки, эмодзи и тихие уведомления',
  'Обновление ленты, композера и чатов: фото в постах выглядят аккуратно в любом формате, а мелкие раздражители убраны.',
  $changes$[
    {"kind": "fixed", "text": "Фото в ленте больше не обрезаются: единая рамка для портретных, квадратных и панорамных кадров, изображение показывается целиком."},
    {"kind": "fixed", "text": "Лимит на фото поста поднят с 1 МБ до 8 МБ на изображение — можно прикрепить до 4 штук."},
    {"kind": "added", "text": "Эмодзи-пикер в композере и чатах: вставка по курсору, можно добавить несколько эмодзи подряд."},
    {"kind": "added", "text": "Звук входящего сообщения и счётчик непрочитанных на вкладке «Чаты»."},
    {"kind": "added", "text": "Две темы на выбор: «Хэллоуин» (по умолчанию) и «Классика»."},
    {"kind": "fixed", "text": "Сообщения больше не дублируются в уведомлениях — непрочитанное видно только в «Чатах»."},
    {"kind": "improved", "text": "Превью картинок в композере теперь совпадает с тем, как пост выглядит в ленте."},
    {"kind": "improved", "text": "Ускорены загрузка ленты и профиля, стабильнее работают постоянные ссылки, репосты и комментарии."},
    {"kind": "improved", "text": "Убраны лишние праздничные блоки — осталась только тема «Хэллоуин»."}
  ]$changes$::jsonb,
  '2026-10-27T12:00:00Z'::timestamptz
where not exists (select 1 from public.changelog_entries);
