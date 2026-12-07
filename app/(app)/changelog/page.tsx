import type { Metadata } from "next";
import Image from "next/image";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import {
  getChangelogEntries,
  nextVersion,
  type ChangelogChangeKind,
} from "@/lib/changelog";
import { ChangelogForm } from "@/app/components/changelog-form";
import { SparkleIcon } from "@/app/components/icons";

export const metadata: Metadata = {
  title: "Что нового",
  description:
    "Дневник обновлений Pulse: новые возможности, исправления и улучшения.",
};

const groups: {
  kind: ChangelogChangeKind;
  label: string;
  dot: string;
  text: string;
}[] = [
  {
    kind: "added",
    label: "Добавлено",
    dot: "bg-accent",
    text: "text-accent",
  },
  {
    kind: "fixed",
    label: "Исправлено",
    dot: "bg-[#f0a9b5]",
    text: "text-[#f0a9b5]",
  },
  {
    kind: "improved",
    label: "Улучшено",
    dot: "bg-violet",
    text: "text-violet",
  },
];

export default function ChangelogPage() {
  return (
    <>
      <header className="mb-3.5 px-1">
        <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.18em] text-accent">
          <SparkleIcon size={13} /> Devblog
        </p>
        <h1 className="mt-1 font-display text-[32px] font-semibold leading-none text-ink sm:text-[36px]">
          Что нового
        </h1>
        <p className="mt-1 text-[12.5px] text-muted">
          Версии, исправления и маленькие победы Pulse.
        </p>
      </header>

      <Suspense fallback={<ChangelogSkeleton />}>
        <ChangelogContent />
      </Suspense>
    </>
  );
}

async function ChangelogContent() {
  await connection();

  const [user, entries] = await Promise.all([
    getCurrentUser(),
    getChangelogEntries(),
  ]);

  return (
    <>
      {user?.isAdmin ? (
        <div className="mb-3.5">
          <ChangelogForm suggestedVersion={nextVersion(entries[0]?.version)} />
        </div>
      ) : null}

      <div className="flex flex-col gap-3.5">
        {entries.map((entry, entryIndex) => (
          <article
            key={entry.id}
            className="ui-surface overflow-hidden rounded-[24px] border border-line/70 bg-card/80 p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold leading-none text-[var(--color-accent-ink)]">
                v{entry.version}
              </span>
              <time
                dateTime={entry.dateTime}
                className="text-[11.5px] text-faint"
              >
                {entry.date}
              </time>
              {entryIndex === 0 ? (
                <span className="rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
                  последнее
                </span>
              ) : null}
            </div>

            <h2 className="mt-2.5 font-display text-[22px] font-semibold leading-tight text-ink sm:text-[24px]">
              {entry.title}
            </h2>
            {entry.summary ? (
              <p className="mt-1.5 text-[12.5px] leading-5 text-muted">
                {entry.summary}
              </p>
            ) : null}

            {entry.imageUrl ? (
              <div className="relative mt-3 aspect-[16/9] overflow-hidden rounded-2xl border border-line/60 bg-[var(--color-field)]">
                <Image
                  src={entry.imageUrl}
                  alt={`Обложка обновления ${entry.version}`}
                  fill
                  sizes="(min-width: 1024px) 640px, 100vw"
                  className="object-cover"
                />
              </div>
            ) : null}

            <div className="mt-4 flex flex-col gap-3.5">
              {groups.map((group) => {
                const changes = entry.changes.filter(
                  (change) => change.kind === group.kind,
                );

                if (changes.length === 0) {
                  return null;
                }

                return (
                  <section key={group.kind}>
                    <h3 className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em]">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${group.dot}`}
                      />
                      <span className={group.text}>{group.label}</span>
                    </h3>
                    <ul className="mt-2 flex flex-col gap-1.5">
                      {changes.map((change) => (
                        <li
                          key={change.text}
                          className="flex gap-2.5 text-[12.5px] leading-5 text-[var(--color-soft)]"
                        >
                          <span
                            className={`mt-[7px] h-1 w-1 shrink-0 rounded-full ${group.dot}`}
                          />
                          {change.text}
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          </article>
        ))}
      </div>

      <p className="mt-4 px-1 text-[11px] leading-5 text-faint">
        Страница обновляется вместе с приложением. Спасибо, что вы с Pulse.
      </p>
    </>
  );
}

function ChangelogSkeleton() {
  return (
    <div className="flex flex-col gap-3.5">
      <div className="h-[210px] rounded-[24px] border border-line/60 bg-card/60 skeleton" />
      <div className="h-[150px] rounded-[24px] border border-line/60 bg-card/60 skeleton" />
    </div>
  );
}
