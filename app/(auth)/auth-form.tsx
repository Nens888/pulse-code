"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, signup, type AuthState } from "./actions";

type AuthFormProps = {
  mode: "login" | "signup";
  next: string;
  notice?: string | null;
  initialError?: string | null;
  add?: boolean;
};

const initialState: AuthState = {};

const inputClassName =
  "h-11 w-full rounded-xl border border-line bg-[var(--color-field)] px-4 text-[14.5px] text-ink outline-none transition-colors placeholder:text-faint hover:border-[var(--color-line-strong)] focus:border-accent/60 focus:ring-2 focus:ring-accent/15";

const labelClassName = "text-[12.5px] font-medium text-[var(--color-soft)]";
const fieldClassName = "flex flex-col gap-1.5";
const hintClassName = "text-[11.5px] font-normal leading-5 text-faint";

export function AuthForm({
  mode,
  next,
  notice,
  initialError,
  add = false,
}: AuthFormProps) {
  const [loginState, loginAction, loginPending] = useActionState(
    login,
    initialState,
  );
  const [signupState, signupAction, signupPending] = useActionState(
    signup,
    initialState,
  );

  const isLogin = mode === "login";
  const state = isLogin ? loginState : signupState;
  const action = isLogin ? loginAction : signupAction;
  const pending = isLogin ? loginPending : signupPending;
  const error = state.error ?? initialError;

  return (
    <form action={action} className="mt-7 flex flex-col gap-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="add" value={add ? "1" : "0"} />

      {add ? (
        <div className="flex items-start gap-2 rounded-xl border border-accent/25 bg-accent/[0.07] px-4 py-3">
          <p className="flex-1 text-[12.5px] leading-5 text-[var(--color-soft)]">
            Текущий аккаунт останется в переключателе — можно вернуться к нему
            в один клик.
          </p>
          <Link
            href="/"
            className="shrink-0 text-[12px] font-semibold text-accent underline-offset-4 hover:underline"
          >
            Отмена
          </Link>
        </div>
      ) : null}

      {notice ? (
        <p
          role="status"
          className="rounded-xl border border-violet/25 bg-violet/[0.08] px-4 py-3 text-[13px] leading-5 text-[var(--color-soft)]"
        >
          {notice}
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-[#5c2b34] bg-[#241318] px-4 py-3 text-[13px] leading-5 text-[#f0b7c0]"
        >
          {error}
        </p>
      ) : null}

      {state.code === "email-taken" ? (
        <Link
          href={`/login?next=${encodeURIComponent(next)}${add ? "&add=1" : ""}`}
          className="flex h-10 items-center justify-center rounded-full border border-line bg-white/[0.04] px-4 text-[12.5px] font-medium text-[var(--color-soft)] transition-colors hover:border-accent/40 hover:bg-white/[0.07] hover:text-accent"
        >
          Войти в существующий аккаунт
        </Link>
      ) : null}

      {!isLogin ? (
        <div className={fieldClassName}>
          <label htmlFor="username" className={labelClassName}>
            Username
          </label>
          <input
            id="username"
            name="username"
            type="text"
            required
            minLength={3}
            maxLength={30}
            pattern="[A-Za-z0-9_]{3,30}"
            autoComplete="username"
            spellCheck={false}
            placeholder="qwerty"
            aria-describedby="username-hint"
            className={inputClassName}
          />
          <p id="username-hint" className={hintClassName}>
            Латиница, цифры и _. Виден как @username.
          </p>
        </div>
      ) : null}

      <div className={fieldClassName}>
        <label htmlFor="email" className={labelClassName}>
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          className={inputClassName}
        />
      </div>

      <div className={fieldClassName}>
        <label htmlFor="password" className={labelClassName}>
          Пароль
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={6}
          maxLength={72}
          autoComplete={isLogin ? "current-password" : "new-password"}
          placeholder={isLogin ? "Ваш пароль" : "Минимум 6 символов"}
          className={inputClassName}
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="mt-1 flex h-11 items-center justify-center rounded-full bg-accent px-5 text-[13.5px] font-bold text-[var(--color-accent-ink)] transition-colors hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending
          ? "Подождите…"
          : isLogin
            ? "Войти"
            : "Создать аккаунт"}
      </button>

      <p className="mt-1 text-center text-[12.5px] leading-6 text-muted">
        {isLogin ? (
          <>
            Ещё нет аккаунта?{" "}
            <Link
              href={`/register?next=${encodeURIComponent(next)}${add ? "&add=1" : ""}`}
              className="font-semibold text-accent underline-offset-4 hover:underline"
            >
              Зарегистрироваться
            </Link>
          </>
        ) : (
          <>
            Уже есть аккаунт?{" "}
            <Link
              href={`/login?next=${encodeURIComponent(next)}${add ? "&add=1" : ""}`}
              className="font-semibold text-accent underline-offset-4 hover:underline"
            >
              Войти
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
