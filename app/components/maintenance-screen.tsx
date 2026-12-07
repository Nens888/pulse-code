import Link from "next/link";
import type { SessionUser } from "@/lib/auth";
import { logout } from "@/app/(auth)/actions";
import { GhostIcon, LogoutIcon, ShieldIcon, WrenchIcon } from "./icons";

/** Экран техработ. Показывается всем, кроме администраторов. */
export function MaintenanceScreen({ user }: { user: SessionUser | null }) {
  return (
    <main className="theme-auth relative flex min-h-screen items-center justify-center px-4 py-10">
      <section className="ui-surface w-full max-w-[520px] rounded-[30px] border border-accent/20 bg-panel/95 p-6 text-center shadow-[0_30px_90px_-30px_rgba(0,0,0,0.9)] backdrop-blur-sm sm:p-9">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-accent/25 bg-accent/10 text-accent">
          <WrenchIcon size={28} />
        </span>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.18em] text-accent">
          <span className="animate-flicker">✦</span> Pulse · maintenance
        </p>

        <h1 className="mt-2 font-display text-[34px] font-semibold leading-tight tracking-[-0.01em] text-ink sm:text-[40px]">
          Сейчас идут технические работы
        </h1>

        <p className="mx-auto mt-3 max-w-[380px] text-[13px] leading-6 text-muted">
          Мы обновляем Pulse и скоро вернёмся. Спасибо за терпение — сайт снова
          откроется сразу после обновления.
        </p>

        <div className="mt-6 border-t border-line/60 pt-5">
          {user?.isAdmin ? (
            <>
              <p className="flex items-center justify-center gap-1.5 text-[12.5px] font-semibold text-ink">
                <ShieldIcon size={15} className="text-accent" />
                Вы администратор — доступ к сайту сохранён.
              </p>
              <Link
                href="/"
                className="mt-3 inline-flex h-10 items-center justify-center gap-2 rounded-full bg-accent px-5 text-[12.5px] font-bold text-[var(--color-accent-ink)] transition-colors hover:bg-accent-soft"
              >
                Перейти на сайт
              </Link>
            </>
          ) : user ? (
            <>
              <p className="flex items-center justify-center gap-1.5 text-[12px] text-muted">
                <GhostIcon size={15} />
                Вы вошли как @{user.username}, но доступ временно ограничен.
              </p>
              <form action={logout} className="mt-3">
                <button
                  type="submit"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-line bg-white/[0.04] px-5 text-[12.5px] font-semibold text-[var(--color-soft)] transition-colors hover:border-accent/40 hover:text-accent"
                >
                  <LogoutIcon size={15} />
                  Выйти
                </button>
              </form>
            </>
          ) : (
            <>
              <p className="text-[12px] text-muted">
                Если вы администратор, войдите в свой аккаунт, чтобы получить доступ к сайту.
              </p>
              <Link
                href="/login"
                className="mt-3 inline-flex h-10 items-center justify-center rounded-full border border-line bg-white/[0.04] px-5 text-[12.5px] font-semibold text-[var(--color-soft)] transition-colors hover:border-accent/40 hover:text-accent"
              >
                Войти
              </Link>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
