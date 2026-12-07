-- Pulse · репосты, сообщения, уведомления и медиа в постах
-- Примените после 20261026010000_feed_and_storage.sql.

-- ─────────────────────────────────────────────
-- Репосты
-- ─────────────────────────────────────────────

create table if not exists public.reposts (
  user_id uuid not null references public.profiles (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

create index if not exists reposts_post_id_idx
  on public.reposts (post_id);
create index if not exists reposts_user_id_created_at_idx
  on public.reposts (user_id, created_at desc);

alter table public.reposts enable row level security;

drop policy if exists "Reposts are publicly readable" on public.reposts;
create policy "Reposts are publicly readable"
  on public.reposts for select
  using (true);

drop policy if exists "Users can repost from their own account" on public.reposts;
create policy "Users can repost from their own account"
  on public.reposts for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can remove their own reposts" on public.reposts;
create policy "Users can remove their own reposts"
  on public.reposts for delete
  using (auth.uid() = user_id);

-- ─────────────────────────────────────────────
-- Личные сообщения (диалоги один-на-один)
-- ─────────────────────────────────────────────

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint messages_content_length check (char_length(content) between 1 and 4000),
  constraint messages_no_self check (sender_id <> recipient_id)
);

create index if not exists messages_pair_created_at_idx
  on public.messages (sender_id, recipient_id, created_at desc);
create index if not exists messages_recipient_unread_idx
  on public.messages (recipient_id, read_at);

alter table public.messages enable row level security;

drop policy if exists "Users can read their own messages" on public.messages;
create policy "Users can read their own messages"
  on public.messages for select
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

drop policy if exists "Users can send messages" on public.messages;
create policy "Users can send messages"
  on public.messages for insert
  with check (auth.uid() = sender_id);

drop policy if exists "Recipients can mark messages as read" on public.messages;
create policy "Recipients can mark messages as read"
  on public.messages for update
  using (auth.uid() = recipient_id)
  with check (auth.uid() = recipient_id);

-- ─────────────────────────────────────────────
-- Уведомления
-- ─────────────────────────────────────────────

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  actor_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('like', 'comment', 'repost', 'follow', 'message')),
  post_id uuid references public.posts (id) on delete cascade,
  preview text,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint notifications_no_self check (user_id <> actor_id)
);

create index if not exists notifications_user_created_at_idx
  on public.notifications (user_id, created_at desc);
create index if not exists notifications_user_unread_idx
  on public.notifications (user_id, read_at);

alter table public.notifications enable row level security;

drop policy if exists "Users can read their own notifications" on public.notifications;
create policy "Users can read their own notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

drop policy if exists "Users can create notifications for others" on public.notifications;
create policy "Users can create notifications for others"
  on public.notifications for insert
  with check (auth.uid() = actor_id and user_id <> actor_id);

drop policy if exists "Users can mark notifications as read" on public.notifications;
create policy "Users can mark notifications as read"
  on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can clear notifications" on public.notifications;
create policy "Users can clear notifications"
  on public.notifications for delete
  using (auth.uid() = user_id or auth.uid() = actor_id);

-- ─────────────────────────────────────────────
-- Поиск по людям: быстрый ILIKE по имени и @юзернейму
-- ─────────────────────────────────────────────

create extension if not exists pg_trgm;

create index if not exists profiles_username_trgm_idx
  on public.profiles using gin (username gin_trgm_ops);
create index if not exists profiles_display_name_trgm_idx
  on public.profiles using gin (display_name gin_trgm_ops);

-- ─────────────────────────────────────────────
-- Посты можно публиковать с картинкой без текста
-- ─────────────────────────────────────────────

alter table public.posts drop constraint if exists posts_content_length;
alter table public.posts
  add constraint posts_content_length check (char_length(content) <= 5000);

alter table public.posts drop constraint if exists posts_has_body;
alter table public.posts
  add constraint posts_has_body check (
    char_length(btrim(content)) > 0
    or coalesce(array_length(media_urls, 1), 0) > 0
  );

-- ─────────────────────────────────────────────
-- Realtime для новых сообщений
-- ─────────────────────────────────────────────

do $$
begin
  alter publication supabase_realtime add table public.messages;
exception
  when duplicate_object then null;
  when undefined_object then null;
end
$$;

do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception
  when duplicate_object then null;
  when undefined_object then null;
end
$$;

-- ─────────────────────────────────────────────
-- Storage: картинки постов
-- ─────────────────────────────────────────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Post media is publicly readable" on storage.objects;
create policy "Post media is publicly readable"
  on storage.objects for select
  using (bucket_id = 'media');

drop policy if exists "Users can upload their own post media" on storage.objects;
create policy "Users can upload their own post media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete their own post media" on storage.objects;
create policy "Users can delete their own post media"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
