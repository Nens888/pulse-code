# Pulse

<p align="center">
  <img src="docs/banner.png" alt="Pulse" width="720" />
</p>

<p align="center">
  Социальная сеть на Next.js 16, React 19 и Supabase: лента, профили, чаты,
  уведомления, Pulse AI и глубокая кастомизация интерфейса.
</p>

<p align="center">
  <a href="#быстрый-старт">Быстрый старт</a> ·
  <a href="#supabase">Supabase</a> ·
  <a href="#маршруты">Маршруты</a> ·
  <a href="#деплой">Деплой</a> ·
  <a href="#структура-проекта">Структура</a>
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16.4.3-000000?logo=nextdotjs&logoColor=white" />
  <img alt="React" src="https://img.shields.io/badge/React-19.3-61DAFB?logo=react&logoColor=black" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth%20%2B%20Storage-3FCF8E?logo=supabase&logoColor=white" />
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-%3E%3D20.9-339933?logo=nodedotjs&logoColor=white" />
</p>

**Pulse** — полноценная социальная сеть с тёмным интерфейсом и русской
локализацией. Проект построен на серверных компонентах Next.js, Server Actions
и Supabase: PostgreSQL с RLS, Supabase Auth, Storage и Realtime. Pulse AI
стримит ответы Google Gemini через серверный route, поэтому ключ модели никогда
не попадает в браузер.

## Возможности

### Лента и публикации

- Хронологическая и популярная лента (`/?tab=popular`).
- Композер: до 5000 символов, эмодзи-пикер, до 4 изображений по 8 МБ.
- Лайки, репосты, комментарии и ответы на комментарии.
- Постоянные ссылки на посты (`/post/[id]`), удаление своих постов.
- Жалобы на посты с причинами и разбором в админ-панели.
- Адаптивные изображения: сохранение пропорций, полноэкранный просмотр.

### Профили и подписки

- Обложка, аватар, отображаемое имя, неизменяемый `@username` и bio.
- Публичный профиль `/u/[username]` и личный `/profile`.
- Вкладки «Публикации», «Лайки» и «Репосты».
- Подписки, подписчики и рекомендации людей.
- Бейдж администратора в ленте, профилях, комментариях, чатах и поиске.

### Чаты

- Личные диалоги с Realtime-обновлениями и polling-фолбэком.
- Непрочитанные сообщения, отметка прочтения и живые счётчики.
- Текст до 4000 символов, эмодзи и вложения: изображения до 8 МБ, видео до 25 МБ.
- Реакции, ответы на сообщения, закреплённые диалоги и закреплённые сообщения.
- Поиск по переписке с переходом к найденному сообщению.
- Удаление сообщений у себя или у обоих, скрытие диалога.
- Свой фон для каждого чата, звук нового сообщения, просмотр медиа в лайтбоксе.

### Уведомления и поиск

- Уведомления о лайках, комментариях, репостах, подписках и сообщениях.
- Отметка прочитанным, очистка списка и счётчики в интерфейсе.
- Поиск по людям, `@username` и тексту постов.
- Раздел «Интересное» с трендами по хэштегам и популярными постами.

### Pulse AI

- Отдельный чат `/ai` с историей диалогов в Supabase.
- Потоковые ответы Gemini, быстрые подсказки, остановка, копирование и перевод.
- Генерация кастомной темы прямо из чата: фон, акцент, прозрачность, стекло и шрифт.
- Ключ `GEMINI_API_KEY` используется только на сервере.
- Необязательный `GEMINI_PROXY` для сетей, где домен Gemini недоступен напрямую.

### Оформление

- Две базовые темы: «Хэллоуин» и «Классика».
- Кастомизация интерфейса: фон страницы, акцент, прозрачность карточек,
  «жидкое стекло», шрифты и раскладка правой колонки.
- Три сохраняемых слота оформления на аккаунт.
- Тема применяется до гидратации, без вспышки светлого фона.
- Обложка для записей devblog.

### Администрирование

- Флаг `profiles.is_admin`; поднять его можно только через SQL Editor или
  `service_role` — триггер запрещает менять флаг из приложения.
- Режим технических работ: не-администраторы видят `/maintenance`.
- Панель жалоб с удалением постов.
- Devblog «Что нового» с версиями и типами изменений.

## Стек

| Слой | Технологии |
| --- | --- |
| Каркас | Next.js 16.4.3 (App Router, Cache Components, Turbopack) |
| UI | React 19.3, Tailwind CSS 4, собственные CSS-токены и компоненты |
| Язык | TypeScript 5 |
| База | Supabase PostgreSQL, RLS-политики, RPC-функции, триггеры |
| Auth | Supabase Auth: email + пароль, подтверждение email, PKCE-callback |
| Файлы | Supabase Storage: `avatars`, `covers`, `media`, `chat-media` |
| Realtime | Supabase Realtime для сообщений, реакций, закреплений и уведомлений |
| AI | Google Gemini REST API, SSE-стриминг, опциональный `undici` ProxyAgent |
| Деплой | Vercel или любой Node.js-хостинг |

Требуется **Node.js >= 20.9.0**.

## Быстрый старт

```bash
git clone https://github.com/<your-username>/pulse.git
cd pulse-dev
npm install
```

Скопируйте пример окружения и заполните значения:

```bash
# macOS / Linux
cp .env.example .env.local

# Windows PowerShell
Copy-Item .env.example .env.local
```

Запустите dev-сервер:

```bash
npm run dev
```

Приложение откроется на [http://localhost:3000](http://localhost:3000).

Без переменных Supabase приложение поднимается как UI-каркас, но вход,
лента, чаты и остальные данные работать не будут. Для полноценного запуска
нужен проект Supabase и применённые миграции.

## Переменные окружения

| Переменная | Обязательна | Назначение |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Да | URL проекта Supabase, например `https://<project-ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Да | Публичный anon-ключ Supabase |
| `NEXT_PUBLIC_SITE_URL` | Рекомендуется | Публичный адрес приложения для ссылок подтверждения email |
| `GEMINI_API_KEY` | Нет | Ключ Google AI Studio; без него Pulse AI отключён |
| `GEMINI_MODEL` | Нет | Модель Gemini, по умолчанию `gemini-2.5-flash` |
| `GEMINI_PROXY` | Нет | HTTP-прокси только для серверных запросов к Gemini |
| `SUPABASE_SERVICE_ROLE_KEY` | Нет | Только для серверных админ-задач; текущий код его не использует |

> `NEXT_PUBLIC_*` попадают в браузер. Anon-ключ Supabase для этого и
> предназначен, а доступ к данным ограничивают RLS-политики. Никогда не
> добавляйте `SUPABASE_SERVICE_ROLE_KEY` или `GEMINI_API_KEY` в переменные с
> префиксом `NEXT_PUBLIC_`.

## Supabase

### 1. Создайте проект

Создайте проект в [Supabase Dashboard](https://supabase.com/dashboard) и
возьмите `Project URL` и `anon public key` из **Project Settings → API**.

### 2. Примените миграции

Все миграции лежат в `supabase/migrations/` и применяются по порядку.

Через Supabase CLI:

```bash
supabase link --project-ref <project-ref>
supabase db push
```

Либо откройте SQL Editor и выполните файлы по возрастанию имени:

| Файл | Что добавляет |
| --- | --- |
| `20261026000000_init.sql` | `profiles`, `posts`, `follows`, `likes`, RLS, индексы, триггер создания профиля |
| `20261026010000_feed_and_storage.sql` | `comments`, бакеты `avatars` (2 МБ) и `covers` (6 МБ) |
| `20261026020000_social.sql` | `reposts`, `messages`, `notifications`, `media` (8 МБ), `pg_trgm`, Realtime |
| `20261027000000_admin_and_changelog.sql` | `profiles.is_admin`, защита флага, `changelog_entries` и первая запись devblog |
| `20261027010000_chat_media.sql` | Вложения чатов и бакет `chat-media` (25 МБ) |
| `20261027020000_chat_controls.sql` | `message_hidden`, `message_reactions`, функции скрытия/удаления диалога, счётчик непрочитанного |
| `20261027030000_changelog_image.sql` | Обложка записи devblog |
| `20261027040000_ai_chat.sql` | `ai_conversations` и `ai_messages` для Pulse AI |
| `20261029000000_maintenance_mode.sql` | `app_settings` и глобальный режим технических работ |
| `20261029010000_pins_replies_reports.sql` | Ответы, закрепления, жалобы на посты и право админа удалять любой пост |

Без миграций из блока social не работают репосты, чаты, уведомления и медиа.
Без `admin_and_changelog` не работают бейдж администратора и devblog.

### 3. Настройте Auth

В **Authentication → URL Configuration** укажите:

- **Site URL**: `http://localhost:3000` для разработки или ваш production-домен.
- **Redirect URLs**:
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/auth/confirm`
  - те же пути для production-домена.

Если письмо подтверждения открывается на другом устройстве и PKCE-обмен не
срабатывает, измените шаблон «Confirm signup» на ссылку:

```text
{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/
```

После деплоя добавьте production-домен в **Site URL** и **Redirect URLs**, иначе
Supabase будет возвращать пользователя на localhost.

### 4. Выдайте администратора

После регистрации выполните в SQL Editor:

```sql
update public.profiles
set is_admin = true
where username = 'your_username';
```

Триггер не позволит выставить `is_admin` из приложения, но SQL Editor и
`service_role` могут менять флаг напрямую.

### 5. Типы базы (опционально)

`types/database.ts` описывает схему вручную. После изменений таблиц типы можно
перегенерировать:

```bash
npx supabase gen types typescript --project-id <project-ref> > types/database.ts
```

## Запуск и сборка

```bash
npm run dev      # разработка
npm run build    # production-сборка
npm run start    # запуск собранного приложения
npm run lint     # ESLint
```

Production-сборка требует заполненных переменных Supabase. Для локальной
проверки production-режима:

```bash
npm run build
npm run start
```

## Маршруты

| Путь | Экран | Доступ |
| --- | --- | --- |
| `/` | Лента и композер | Авторизованные |
| `/interesting` | Тренды и рекомендации | Авторизованные |
| `/chats` | Список диалогов | Авторизованные |
| `/chats/[username]` | Диалог с пользователем | Авторизованные |
| `/notifications` | Уведомления | Авторизованные |
| `/search` | Поиск людей и постов | Авторизованные |
| `/profile` | Свой профиль | Авторизованные |
| `/u/[username]` | Публичный профиль | Авторизованные |
| `/post/[id]` | Пост и комментарии | Авторизованные |
| `/ai` | Pulse AI | Авторизованные |
| `/settings` | Настройки | Авторизованные |
| `/changelog` | Devblog «Что нового» | Авторизованные |
| `/admin` | Админ-панель | Только администраторы |
| `/login` | Вход | Гости |
| `/register` | Регистрация | Гости |
| `/maintenance` | Экран технических работ | Публичный во время работ |
| `/auth/callback` | PKCE-callback Supabase | Публичный |
| `/auth/confirm` | Подтверждение email по `token_hash` | Публичный |
| `/api/badges` | Счётчики непрочитанного | Авторизованные |
| `/api/ai` | Потоковый ответ Pulse AI | Авторизованные |

Приватные маршруты защищены в `proxy.ts`: неавторизованного пользователя
перебрасывает на `/login?next=...`, а авторизованного — с `/login` и
`/register` обратно в приложение. Во время технических работ доступ к сайту
остаётся только у администраторов.

## Структура проекта

```text
app/
  (app)/                 # приватная часть приложения
    layout.tsx           # AppShell с Suspense-слотами
    page.tsx             # лента
    admin/               # админ-панель
    ai/                  # Pulse AI
    changelog/           # devblog
    chats/               # список диалогов и /chats/[username]
    interesting/         # тренды и рекомендации
    notifications/       # уведомления
    post/[id]/           # постоянная ссылка на пост
    profile/             # свой профиль
    search/              # поиск
    settings/            # настройки
    u/[username]/        # публичный профиль
  (auth)/                # вход, регистрация, server actions
  actions/               # posts, social, chats, profile, settings, admin, ai, changelog
  api/                   # /api/ai и /api/badges
  auth/                  # callback и confirm Supabase
  components/            # оболочка, карточки, чат, темы, кастомизация, иконки
  maintenance/           # экран технических работ
  layout.tsx             # шрифты, метаданные, ThemeScript
  globals.css            # токены дизайна, темы, анимации, скелетоны
lib/
  supabase/              # браузерный и серверный клиенты
  ai.ts                  # лимиты и общие типы Pulse AI
  ai-theme.ts            # разбор и применение тем от AI
  gemini.ts              # запросы к Gemini и SSE-стриминг
  auth.ts                # текущий пользователь
  posts.ts               # лента, лайки, репосты, комментарии, поиск
  profiles.ts            # профили, подписки, рекомендации
  chats.ts               # диалоги, сообщения, реакции, поиск
  notifications.ts       # уведомления и счётчики
  discover.ts            # тренды и подборки
  changelog.ts           # записи devblog
  maintenance.ts         # состояние технических работ
  reports.ts             # жалобы на посты
  ui-settings.ts         # настройки интерфейса и цветовые утилиты
supabase/migrations/     # SQL-миграции
types/database.ts        # типы схемы БД
proxy.ts                 # защита маршрутов и обновление auth-сессии
docs/                    # изображения для README
```

## Как это устроено

- **Server Components и Server Actions.** Данные читаются на сервере, мутации
  идут через actions. Клиентские компоненты отвечают за оптимистичный UI,
  модальные окна, лайтбокс и Realtime.
- **RLS — граница безопасности.** Anon-ключ публичен, поэтому доступ к строкам
  и файлам ограничен политиками PostgreSQL и Storage. Проверки администратора
  дублируются на сервере в actions.
- **Сессия Supabase.** `proxy.ts` обновляет cookies и проверяет пользователя на
  каждом запросе; серверные клиенты создаются заново на каждый запрос.
- **PPR и Suspense.** Сайдбар, верхняя панель, правая колонка и мобильное меню
  рендерятся независимыми слотами, чтобы статическая оболочка отдавалась быстро.
- **Realtime + polling.** Чаты, реакции, закрепления и уведомления приходят по
  Supabase Realtime; при недоступности Realtime счётчики и сообщения
  подтягиваются периодическим опросом.
- **Pulse AI.** Браузер отправляет историю в `/api/ai`, сервер добавляет
  системный промпт и стримит ответ Gemini. Ключ и прокси остаются на сервере.
- **Темы без вспышки.** Выбор темы и настройки интерфейса применяются
  серверным/инлайн-скриптом до гидратации, а хранятся в `localStorage`.

## Деплой

### Vercel

1. Импортируйте репозиторий в Vercel; framework определится как Next.js.
2. Добавьте переменные окружения:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` — production-домен
   - `GEMINI_API_KEY` — если нужен Pulse AI
   - `GEMINI_MODEL` — опционально
3. Не задавайте `GEMINI_PROXY` со значением `127.0.0.1` на Vercel: внутри
   serverless-функции loopback указывает на саму функцию. Код игнорирует такой
   прокси и пишет предупреждение в лог.
4. Добавьте production-домен в Supabase **Site URL** и **Redirect URLs**.
5. Задеплойте проект.

Pulse AI использует `maxDuration = 60` для route `/api/ai`; учитывайте лимиты
выбранного тарифа Vercel.

### Другой Node.js-хостинг

```bash
npm ci
npm run build
npm run start
```

Нужен Node.js >= 20.9.0, переменные окружения из таблицы выше и обратный прокси
с HTTPS. Убедитесь, что `NEXT_PUBLIC_SITE_URL` совпадает с публичным адресом:
от него зависят ссылки в письмах Supabase.

## Безопасность

- `.env.local` и другие `.env*` уже в `.gitignore`; в репозиторий попадает
  только `.env.example` без значений.
- Anon-ключ Supabase можно показывать браузеру, но только вместе с корректными
  RLS-политиками. `service_role` и `GEMINI_API_KEY` — только сервер.
- Флаг администратора защищён триггером БД; интерфейс не является границей
  безопасности.
- Если ключ всё же попал в коммит, отзовите его в Google AI Studio / Supabase и
  очистите историю Git, а не просто удаляйте файл новым коммитом.

## Устранение неполадок

| Симптом | Что проверить |
| --- | --- |
| «Supabase не настроен» | Заполнены ли `NEXT_PUBLIC_SUPABASE_URL` и `NEXT_PUBLIC_SUPABASE_ANON_KEY`, перезапущен ли dev-сервер |
| Письмо ведёт на localhost | `NEXT_PUBLIC_SITE_URL`, **Site URL** и **Redirect URLs** в Supabase |
| Не работают чаты, репосты, уведомления | Применена ли `20261026020000_social.sql` и включён ли Realtime |
| Не работают закрепления и жалобы | Применена ли `20261029010000_pins_replies_reports.sql` |
| Pulse AI отвечает 503 | Задан ли `GEMINI_API_KEY`; при сетевой ошибке — `GEMINI_PROXY` или VPN |
| Pulse AI не работает на Vercel | Уберите loopback-прокси из `GEMINI_PROXY` |
| Нет бейджа администратора | Выполнен ли `update public.profiles set is_admin = true ...` |
| Сборка падает на типах БД | Примените все миграции и перегенерируйте `types/database.ts` |

## Скриншоты

<p align="center">
  <img src="docs/themes.png" alt="Темы Pulse" width="820" />
</p>

---

Проект использует только публичные npm-пакеты и сервисы Supabase / Google
Gemini. Секретов, персональных данных и привязки к конкретному аккаунту в
репозитории нет.
