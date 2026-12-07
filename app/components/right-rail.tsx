import Link from "next/link";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getTrends } from "@/lib/discover";
import { getFollowSuggestions } from "@/lib/profiles";
import { FlameIcon, SparkleIcon } from "./icons";
import { PersonRow } from "./person-row";
import { RailWidgets } from "./rail-widgets";

export async function RightRail() {
  await connection();

  const user = await getCurrentUser();
  const [trends, people] = await Promise.all([
    getTrends(5),
    getFollowSuggestions(user?.id ?? null, 3),
  ]);

  const trendsCard = (
    <section className="ui-surface rounded-[22px] border border-line/70 bg-card/80 p-4">
      <h2 className="flex items-center gap-2 text-[14px] font-semibold text-ink">
        <FlameIcon size={16} className="text-accent" />
        В тренде
      </h2>

      {trends.length > 0 ? (
        <ol className="mt-2.5 flex flex-col">
          {trends.map((trend, index) => (
            <li key={trend.tag}>
              <Link
                href={`/search?q=${encodeURIComponent(trend.tag)}`}
                className="-mx-2 flex items-start justify-between gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-white/[0.04]"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[12.5px] font-medium text-soft">
                    #{trend.tag}
                  </span>
                  <span className="block text-[10.5px] text-faint">
                    {trend.count} упоминаний
                  </span>
                </span>
                <span className="pt-0.5 text-[10.5px] font-semibold tabular-nums text-faint">
                  0{index + 1}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-2 text-[12px] leading-5 text-muted">
          Пока тихо. Опубликуйте пару постов с #хэштегами — и тренды оживут.
        </p>
      )}

      <Link
        href="/interesting"
        className="mt-2 inline-flex text-[12px] font-semibold text-accent transition-colors hover:text-accent-soft"
      >
        Все тренды →
      </Link>
    </section>
  );

  const peopleCard = (
    <section className="ui-surface rounded-[22px] border border-line/70 bg-card/80 p-4">
      <h2 className="flex items-center gap-2 text-[14px] font-semibold text-ink">
        <SparkleIcon size={16} className="text-violet" />
        Кого читать
      </h2>

      {people.length > 0 ? (
        <div className="mt-3 flex flex-col gap-3">
          {people.map((person) => (
            <PersonRow
              key={person.id}
              person={person}
              viewerId={user?.id ?? null}
              compact
              showBio={false}
              showMessage={false}
            />
          ))}
        </div>
      ) : (
        <p className="mt-2 text-[12px] leading-5 text-muted">
          Новые голоса появятся здесь, как только зарегистрируются.
        </p>
      )}

      <Link
        href="/search"
        className="mt-3 inline-flex text-[12px] font-semibold text-soft transition-colors hover:text-accent"
      >
        Найти людей →
      </Link>
    </section>
  );

  return (
    <aside
      className="sticky top-4 hidden h-fit min-w-0 flex-col gap-3.5 self-start xl:flex"
      aria-label="Что происходит"
    >
      <RailWidgets
        widgets={[
          { id: "trends", label: "В тренде", node: trendsCard },
          { id: "people", label: "Кого читать", node: peopleCard },
        ]}
      />

      <footer className="px-2 text-[11px] leading-5 text-faint">
        <div className="flex flex-wrap gap-x-3 gap-y-0.5">
          <Link href="/interesting" className="hover:text-ink">
            Интересное
          </Link>
          <Link href="/search" className="hover:text-ink">
            Поиск
          </Link>
          <Link href="/settings" className="hover:text-ink">
            Настройки
          </Link>
          <Link href="/changelog" className="hover:text-ink">
            Что нового
          </Link>
        </div>
        <p className="mt-1.5">Pulse · тише, но громче</p>
      </footer>
    </aside>
  );
}

export function RightRailSkeleton() {
  return (
    <aside className="sticky top-4 hidden h-fit flex-col gap-3.5 self-start xl:flex">
      <div className="h-[224px] rounded-[22px] border border-line/60 bg-card/60 skeleton" />
      <div className="h-[190px] rounded-[22px] border border-line/60 bg-card/60 skeleton" />
    </aside>
  );
}
