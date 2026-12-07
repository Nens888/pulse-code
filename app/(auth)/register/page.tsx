import type { Metadata } from "next";
import { safeNextPath } from "@/lib/auth-routes";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = {
  title: "Регистрация",
  description: "Создайте аккаунт в Pulse.",
};

export const instant = false;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const nextValue = params.next;
  const next = safeNextPath(typeof nextValue === "string" ? nextValue : null);
  const addValue = params.add;
  const add = (typeof addValue === "string" ? addValue : null) === "1";

  return (
    <section className="w-full max-w-[436px] rounded-[30px] border border-accent/20 bg-panel/95 p-6 shadow-[0_30px_90px_-30px_rgba(0,0,0,0.9)] backdrop-blur-sm sm:p-8">
      <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-accent">
        <span className="animate-flicker">✦</span> Pulse
      </p>
      <h1 className="mt-2 font-display text-[34px] font-semibold leading-none tracking-[-0.01em] text-ink">
        {add ? "Новый аккаунт" : "Создайте аккаунт"}
      </h1>
      <p className="mt-2 text-[13px] leading-6 text-muted">
        {add
          ? "Зарегистрируйте ещё один аккаунт — текущий останется в переключателе."
          : "Несколько секунд — и вы внутри."}
      </p>

      <AuthForm mode="signup" next={next} add={add} />
    </section>
  );
}
