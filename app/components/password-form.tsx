"use client";

import { useActionState } from "react";
import { changePassword, type PasswordState } from "@/app/actions/settings";
import { CheckIcon } from "./icons";

const initialState: PasswordState = {};

export function PasswordForm() {
  const [state, formAction, pending] = useActionState(
    changePassword,
    initialState,
  );

  return (
    <form action={formAction} className="mt-3.5 flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label
            htmlFor="current-password"
            className="text-[12px] font-medium text-[var(--color-soft)]"
          >
            Текущий пароль
          </label>
          <input
            id="current-password"
            name="currentPassword"
            type="password"
            required
            autoComplete="current-password"
            maxLength={72}
            className="h-10 rounded-xl border border-line bg-[var(--color-field)] px-3 text-[13.5px] text-ink outline-none transition-colors placeholder:text-faint hover:border-[var(--color-line-strong)] focus:border-accent/60 focus:ring-2 focus:ring-accent/15"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="new-password"
            className="text-[12px] font-medium text-[var(--color-soft)]"
          >
            Новый пароль
          </label>
          <input
            id="new-password"
            name="newPassword"
            type="password"
            required
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            placeholder="Минимум 8 символов"
            className="h-10 rounded-xl border border-line bg-[var(--color-field)] px-3 text-[13.5px] text-ink outline-none transition-colors placeholder:text-faint hover:border-[var(--color-line-strong)] focus:border-accent/60 focus:ring-2 focus:ring-accent/15"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="repeat-password"
            className="text-[12px] font-medium text-[var(--color-soft)]"
          >
            Повторите пароль
          </label>
          <input
            id="repeat-password"
            name="repeatPassword"
            type="password"
            required
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            className="h-10 rounded-xl border border-line bg-[var(--color-field)] px-3 text-[13.5px] text-ink outline-none transition-colors placeholder:text-faint hover:border-[var(--color-line-strong)] focus:border-accent/60 focus:ring-2 focus:ring-accent/15"
          />
        </div>
      </div>

      {state.error ? (
        <p
          role="alert"
          className="rounded-xl border border-[#5c2b34] bg-[#241318] px-3.5 py-2.5 text-[12px] leading-5 text-[#f0b7c0]"
        >
          {state.error}
        </p>
      ) : null}

      {state.ok ? (
        <p className="flex items-center gap-1.5 rounded-xl border border-[#2c5138] bg-[#102318] px-3.5 py-2.5 text-[12px] leading-5 text-[#b7e6c7]">
          <CheckIcon size={14} /> Пароль обновлён. Другие сессии остаются
          активными.
        </p>
      ) : null}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="h-9 rounded-full bg-accent px-4 text-[12.5px] font-bold text-[var(--color-accent-ink)] transition-colors hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-55"
        >
          {pending ? "Меняем…" : "Сменить пароль"}
        </button>
      </div>
    </form>
  );
}
