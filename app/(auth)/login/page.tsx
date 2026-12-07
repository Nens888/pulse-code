import type { Metadata } from "next";
import { safeNextPath } from "@/lib/auth-routes";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = {
  title: "Вход",
  description: "Войдите в свой аккаунт Pulse.",
};

export const instant = false;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function readParam(
  params: Record<string, string | string[] | undefined>,
  key: string,
) {
  const value = params[key];
  return typeof value === "string" ? value : null;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const next = safeNextPath(readParam(params, "next"));
  const message = readParam(params, "message");
  const error = readParam(params, "error");
  const add = readParam(params, "add") === "1";

  const notice =
    message === "check-email"
      ? "Аккаунт создан. Мы отправили письмо на вашу почту — подтвердите адрес, чтобы войти."
      : null;

  const initialError =
    error === "auth-callback"
      ? "Ссылка подтверждения недействительна или устарела. Войдите или зарегистрируйтесь снова."
      : null;

  return (
    <section className="w-full max-w-[436px] rounded-[30px] border border-accent/20 bg-panel/95 p-6 shadow-[0_30px_90px_-30px_rgba(0,0,0,0.9)] backdrop-blur-sm sm:p-8">
      <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-accent">
        <span className="animate-flicker">✦</span> Pulse
      </p>
      <h1 className="mt-2 font-display text-[34px] font-semibold leading-none tracking-[-0.01em] text-ink">
        {add ? "Добавить аккаунт" : "С возвращением"}
      </h1>
      <p className="mt-2 text-[13px] leading-6 text-muted">
        {add
          ? "Войдите в другой аккаунт, чтобы быстро переключаться между ними."
          : "Войдите, чтобы вернуться в свою ленту."}
      </p>

      <AuthForm
        mode="login"
        next={next}
        notice={notice}
        initialError={initialError}
        add={add}
      />
    </section>
  );
}
