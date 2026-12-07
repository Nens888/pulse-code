import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { logout } from "@/app/(auth)/actions";
import { getCurrentUser } from "@/lib/auth";
import { getLatestVersion } from "@/lib/changelog";
import { Avatar } from "@/app/components/avatar";
import { CollapsiblePanel } from "@/app/components/collapsible-panel";
import { EditProfileDialog } from "@/app/components/edit-profile-dialog";
import { EmptyState } from "@/app/components/empty-state";
import {
  ChevronRightIcon,
  GhostIcon,
  LogoutIcon,
  MoonIcon,
  SettingsIcon,
  ShieldIcon,
  SparkleIcon,
  UserIcon,
} from "@/app/components/icons";
import { PasswordForm } from "@/app/components/password-form";
import { ThemePicker } from "@/app/components/theme";
import { UiCustomizer } from "@/app/components/ui-customizer";
import { VerifiedBadge } from "@/app/components/verified-badge";

export const metadata: Metadata = {
  title: "Настройки",
  description: "Профиль, безопасность и оформление Pulse.",
};

const sections = [
  { href: "#profile", label: "Профиль", icon: <UserIcon size={14} /> },
  { href: "#security", label: "Безопасность", icon: <SettingsIcon size={14} /> },
  { href: "#theme", label: "Оформление", icon: <MoonIcon size={14} /> },
  { href: "#interface", label: "Интерфейс", icon: <SparkleIcon size={14} /> },
  { href: "#account", label: "Аккаунт", icon: <GhostIcon size={14} /> },
];

export default function SettingsPage() {
  return (
    <>
      <header className="mb-3.5 px-1">
        <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.18em] text-accent">
          <SettingsIcon size={13} /> Настройки
        </p>
        <h1 className="mt-1 font-display text-[32px] font-semibold leading-none text-ink sm:text-[36px]">
          Ваш уголок
        </h1>
        <p className="mt-1 text-[12.5px] text-muted">
          Всё, что можно изменить, — здесь и сразу.
        </p>
      </header>

      <nav
        className="ui-surface mb-3.5 flex flex-wrap gap-1.5 rounded-full border border-line/70 bg-card/70 p-1.5"
        aria-label="Разделы настроек"
      >
        {sections.map((section) => (
          <a
            key={section.href}
            href={section.href}
            className="flex h-8 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-medium text-[var(--color-muted)] transition-colors hover:bg-white/[0.05] hover:text-accent"
          >
            {section.icon}
            {section.label}
          </a>
        ))}
      </nav>

      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsContent />
      </Suspense>
    </>
  );
}

async function SettingsContent() {
  await connection();

  const user = await getCurrentUser();

  if (!user) {
    return (
      <EmptyState
        icon={<SettingsIcon size={26} />}
        title="Войдите в аккаунт"
        description="Настройки доступны авторизованным пользователям."
      />
    );
  }

  const latestVersion = await getLatestVersion();

  return (
    <div className="flex flex-col gap-3.5">
      <section
        id="profile"
        className="ui-surface scroll-mt-24 rounded-[24px] border border-line/70 bg-card/80 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[14px] font-semibold text-ink">Профиль</h2>
            <p className="mt-0.5 text-[11.5px] text-muted">
              Имя, описание, аватар и шапка.
            </p>
          </div>
          <EditProfileDialog user={user} variant="wide" />
        </div>

        <div className="mt-4 flex items-center gap-3.5 rounded-2xl border border-line/60 bg-white/[0.02] p-3">
          <Avatar
            src={user.avatarUrl}
            alt={user.displayName}
            name={user.displayName}
            size={58}
          />
          <div className="min-w-0 flex-1">
            <p className="flex min-w-0 items-center gap-1.5 text-[14px] font-semibold text-ink">
              <span className="truncate">{user.displayName}</span>
              {user.isAdmin ? <VerifiedBadge size={14} /> : null}
            </p>
            <p className="truncate text-[12px] text-muted">@{user.username}</p>
            <p className="mt-1 line-clamp-2 text-[11.5px] leading-4 text-[var(--color-muted)]">
              {user.bio ?? "Описание пока не заполнено."}
            </p>
          </div>
          <Link
            href={`/u/${user.username}`}
            className="hidden h-8 shrink-0 items-center rounded-full border border-line px-3 text-[11.5px] font-medium text-[var(--color-soft)] transition-colors hover:border-accent/40 hover:text-accent sm:flex"
          >
            Открыть профиль
          </Link>
        </div>
      </section>

      <section
        id="security"
        className="ui-surface scroll-mt-24 rounded-[24px] border border-line/70 bg-card/80 p-4 sm:p-5"
      >
        <h2 className="text-[14px] font-semibold text-ink">Безопасность</h2>
        <p className="mt-0.5 text-[11.5px] leading-5 text-muted">
          Для смены пароля подтвердите текущий. Минимум 8 символов.
        </p>
        <PasswordForm />
      </section>

      <section
        id="theme"
        className="ui-surface scroll-mt-24 rounded-[24px] border border-line/70 bg-card/80 p-4 sm:p-5"
      >
        <h2 className="text-[14px] font-semibold text-ink">Оформление</h2>
        <p className="mt-0.5 text-[11.5px] leading-5 text-muted">
          Выбор сохраняется в браузере и не влияет на других людей.
        </p>
        <div className="mt-3.5">
          <ThemePicker />
        </div>
      </section>

      <section
        id="interface"
        className="ui-surface scroll-mt-24 rounded-[24px] border border-line/70 bg-card/80 p-4 sm:p-5"
      >
        <CollapsiblePanel
          title="Интерфейс"
          hint="Фон, акцент, прозрачность плашек, жидкое стекло и раскладка правой колонки."
          anchorId="interface"
        >
          <UiCustomizer userId={user.id} />
        </CollapsiblePanel>
      </section>

      <section
        id="account"
        className="ui-surface scroll-mt-24 rounded-[24px] border border-line/70 bg-card/80 p-4 sm:p-5"
      >
        <h2 className="text-[14px] font-semibold text-ink">Аккаунт</h2>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/60 bg-white/[0.02] px-3.5 py-3">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.12em] text-faint">
              Email
            </p>
            <p className="truncate text-[13px] text-[var(--color-soft)]">
              {user.email ?? "Не привязан"}
            </p>
            <p className="mt-0.5 text-[10.5px] text-faint">
              Email виден только вам и не показывается в профиле.
            </p>
          </div>
          <form action={logout}>
            <button
              type="submit"
              className="flex h-9 items-center gap-1.5 rounded-full border border-[#5c2b34] bg-[#241318] px-3.5 text-[12px] font-semibold text-[#f0b7c0] transition-colors hover:bg-[#301820]"
            >
              <LogoutIcon size={15} />
              Выйти
            </button>
          </form>
        </div>
      </section>

      <Link
        href="/changelog"
        className="ui-surface flex items-center gap-3 rounded-[24px] border border-line/70 bg-card/80 p-4 transition-colors hover:border-accent/40 sm:p-5"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent/10 text-accent">
          <SparkleIcon size={19} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2 text-[14px] font-semibold text-ink">
            Что нового
            <span className="rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-[10px] font-bold leading-none text-accent">
              v{latestVersion}
            </span>
          </span>
          <span className="mt-0.5 block text-[11.5px] leading-5 text-muted">
            Дневник обновлений: исправления, новые возможности и мелочи.
          </span>
        </span>
        <ChevronRightIcon size={16} className="shrink-0 text-faint" />
      </Link>

      {user.isAdmin ? (
        <Link
          href="/admin"
          className="ui-surface flex items-center gap-3 rounded-[24px] border border-accent/25 bg-card/80 p-4 transition-colors hover:border-accent/50 sm:p-5"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent/10 text-accent">
            <ShieldIcon size={19} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-semibold text-ink">
              Админ-панель
            </span>
            <span className="mt-0.5 block text-[11.5px] leading-5 text-muted">
              Технические работы и управление доступом к сайту.
            </span>
          </span>
          <ChevronRightIcon size={16} className="shrink-0 text-faint" />
        </Link>
      ) : null}
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div className="flex flex-col gap-3.5">
      <div className="h-[190px] rounded-[24px] border border-line/60 bg-card/60 skeleton" />
      <div className="h-[210px] rounded-[24px] border border-line/60 bg-card/60 skeleton" />
      <div className="h-[150px] rounded-[24px] border border-line/60 bg-card/60 skeleton" />
    </div>
  );
}
