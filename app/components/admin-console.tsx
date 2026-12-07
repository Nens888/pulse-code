import Link from "next/link";
import { formatRelativeTime } from "@/lib/format";
import type { PostReport } from "@/lib/reports";
import { ChevronRightIcon, ShieldIcon, SparkleIcon, WrenchIcon } from "./icons";
import { AdminReports } from "./admin-reports";
import { MaintenanceToggle } from "./maintenance-toggle";

/** Содержимое админ-панели без проверки прав: её делает страница. */
export function AdminConsole({
  active,
  available,
  updatedAt,
  reports,
  reportsAvailable,
}: {
  active: boolean;
  available: boolean;
  updatedAt: string | null;
  reports: PostReport[];
  reportsAvailable: boolean;
}) {
  return (
    <div className="flex flex-col gap-3.5">
      {!available ? (
        <section className="rounded-[24px] border border-[#5c2b34] bg-[#241318] p-4 sm:p-5">
          <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#f0b7c0]">
            <WrenchIcon size={15} /> Миграция ещё не применена
          </p>
          <p className="mt-1 text-[11.5px] leading-5 text-[#f0b7c0]/85">
            Примените{" "}
            <code className="rounded bg-black/20 px-1 py-0.5 text-[11px]">
              20261029000000_maintenance_mode.sql
            </code>{" "}
            в Supabase. До этого переключатель не сможет сохранить состояние.
          </p>
        </section>
      ) : null}

      <section className="ui-surface rounded-[24px] border border-line/70 bg-card/80 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-1.5 text-[14px] font-semibold text-ink">
              <WrenchIcon size={16} className="text-accent" />
              Технические работы
            </h2>
            <p className="mt-0.5 text-[11.5px] leading-5 text-muted">
              Включите, чтобы временно закрыть сайт для всех, кроме
              администраторов.
            </p>
          </div>

          <span
            className={`shrink-0 rounded-full border px-2.5 py-1 text-[10.5px] font-bold leading-none ${
              active
                ? "border-[#5c2b34] bg-[#241318] text-[#f0b7c0]"
                : "border-accent/30 bg-accent/10 text-accent"
            }`}
          >
            {active ? "Включены" : "Выключены"}
          </span>
        </div>

        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-line/60 bg-white/[0.02] p-3">
          <MaintenanceToggle initialActive={active} available={available} />

          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold text-ink">
              {active
                ? "Сайт закрыт для пользователей без галочки"
                : "Сайт открыт для всех"}
            </p>
            <p className="mt-0.5 text-[11px] leading-4 text-muted">
              {active
                ? "Посетители видят экран «Сейчас идут технические работы». Вы и другие администраторы сохраняете доступ к сайту."
                : "При включении все, у кого нет галочки в профиле, увидят экран технических работ."}
            </p>
            {updatedAt ? (
              <p className="mt-1.5 text-[10.5px] text-faint">
                Последнее изменение: {formatRelativeTime(updatedAt)}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <AdminReports reports={reports} available={reportsAvailable} />

      <section className="ui-surface rounded-[24px] border border-line/70 bg-card/80 p-4 sm:p-5">
        <h2 className="flex items-center gap-1.5 text-[14px] font-semibold text-ink">
          <ShieldIcon size={16} className="text-accent" />
          Кому доступна панель
        </h2>
        <p className="mt-1 text-[11.5px] leading-5 text-muted">
          Только профилям с галочкой администратора. Галочка выдаётся в базе:
        </p>
        <code className="mt-2 block overflow-x-auto rounded-xl border border-line/60 bg-[var(--color-field)] px-3 py-2 text-[11px] leading-5 text-[var(--color-soft)]">
          update public.profiles set is_admin = true where username =
          &apos;ваш_ник&apos;;
        </code>
      </section>

      <Link
        href="/changelog"
        className="ui-surface flex items-center gap-3 rounded-[24px] border border-line/70 bg-card/80 p-4 transition-colors hover:border-accent/40 sm:p-5"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent/10 text-accent">
          <SparkleIcon size={19} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-semibold text-ink">
            Devblog
          </span>
          <span className="mt-0.5 block text-[11.5px] leading-5 text-muted">
            Добавить запись «Что нового» для пользователей.
          </span>
        </span>
        <ChevronRightIcon size={16} className="shrink-0 text-faint" />
      </Link>
    </div>
  );
}
