"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setMaintenanceMode } from "@/app/actions/admin";

/**
 * Переключатель техработ. Состояние подтверждается сервером, поэтому при
 * ошибке (например, миграция не применена) галочка не остаётся включённой.
 */
export function MaintenanceToggle({
  initialActive,
  available,
}: {
  initialActive: boolean;
  available: boolean;
}) {
  const [active, setActive] = useState(initialActive);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function toggle() {
    if (pending || !available) {
      return;
    }

    const next = !active;

    setError(null);

    startTransition(async () => {
      const result = await setMaintenanceMode(next);

      if (result.error) {
        setError(result.error);
        return;
      }

      setActive(result.active ?? next);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        role="switch"
        aria-checked={active}
        aria-label="Технические работы"
        disabled={pending || !available}
        onClick={toggle}
        className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          active
            ? "border-accent/60 bg-accent"
            : "border-line bg-white/[0.08]"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full transition-transform ${
            active
              ? "left-0.5 translate-x-5 bg-[var(--color-accent-ink)]"
              : "left-0.5 translate-x-0 bg-[var(--color-soft)]"
          }`}
        />
      </button>

      {pending ? (
        <span role="status" className="text-[10.5px] text-faint">
          Сохраняем…
        </span>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="max-w-[260px] text-[10.5px] leading-4 text-[#f0b7c0]"
        >
          {error}
        </p>
      ) : null}

      {!available ? (
        <span className="text-[10.5px] leading-4 text-faint">
          Недоступно, пока не применена миграция.
        </span>
      ) : null}
    </div>
  );
}
