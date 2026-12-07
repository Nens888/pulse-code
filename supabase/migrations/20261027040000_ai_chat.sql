-- Pulse · диалоги и сообщения Pulse AI
-- Примените после 20261027030000_changelog_image.sql.

-- ─────────────────────────────────────────────
-- Диалоги
-- ─────────────────────────────────────────────

create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null default 'Новый диалог',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ai_conversations_title_length check (
    char_length(title) between 1 and 120
  )
);

create index if not exists ai_conversations_user_updated_idx
  on public.ai_conversations (user_id, updated_at desc);

alter table public.ai_conversations enable row level security;

drop policy if exists "Users can read their AI conversations" on public.ai_conversations;
create policy "Users can read their AI conversations"
  on public.ai_conversations for select
  using (auth.uid() = user_id);

drop policy if exists "Users can create their AI conversations" on public.ai_conversations;
create policy "Users can create their AI conversations"
  on public.ai_conversations for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their AI conversations" on public.ai_conversations;
create policy "Users can update their AI conversations"
  on public.ai_conversations for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their AI conversations" on public.ai_conversations;
create policy "Users can delete their AI conversations"
  on public.ai_conversations for delete to authenticated
  using (auth.uid() = user_id);

-- ─────────────────────────────────────────────
-- Сообщения
-- ─────────────────────────────────────────────

create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now(),
  constraint ai_messages_content_length check (
    char_length(content) between 1 and 30000
  )
);

create index if not exists ai_messages_conversation_created_idx
  on public.ai_messages (conversation_id, created_at);

alter table public.ai_messages enable row level security;

drop policy if exists "Users can read their AI messages" on public.ai_messages;
create policy "Users can read their AI messages"
  on public.ai_messages for select
  using (
    exists (
      select 1
      from public.ai_conversations c
      where c.id = conversation_id
        and c.user_id = auth.uid()
    )
  );

drop policy if exists "Users can add their AI messages" on public.ai_messages;
create policy "Users can add their AI messages"
  on public.ai_messages for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.ai_conversations c
      where c.id = conversation_id
        and c.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete their AI messages" on public.ai_messages;
create policy "Users can delete their AI messages"
  on public.ai_messages for delete to authenticated
  using (
    exists (
      select 1
      from public.ai_conversations c
      where c.id = conversation_id
        and c.user_id = auth.uid()
    )
  );
