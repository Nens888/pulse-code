import type { ReactNode } from "react";

type EmptyStateProps = {
  icon: ReactNode;
  title: string;
  description: string;
  className?: string;
};

export function EmptyState({ icon, title, description, className = "" }: EmptyStateProps) {
  return (
    <section
      className={`ui-surface flex flex-col items-center justify-center rounded-[24px] border border-line/70 bg-card/80 px-6 py-12 text-center sm:py-14 ${className}`}
    >
      <span className="grid h-14 w-14 place-items-center rounded-full border border-accent/20 bg-accent/[0.06] text-accent">
        {icon}
      </span>
      <h2 className="mt-4 font-display text-[21px] font-semibold leading-tight text-ink">{title}</h2>
      <p className="mt-1.5 max-w-[340px] text-[12.5px] leading-6 text-muted">{description}</p>
    </section>
  );
}
