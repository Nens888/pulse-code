import Image from "next/image";
import Link from "next/link";
import { ThemeToggle } from "@/app/components/theme";
import { AuthAside } from "./auth-aside";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="theme-auth relative flex min-h-screen flex-col overflow-hidden">
      <header className="relative z-10 mx-auto flex w-full max-w-[1140px] items-center justify-between px-5 py-6 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-full"
          aria-label="Pulse — на главную"
        >
          <Image
            src="/logo.png"
            alt=""
            width={886}
            height={880}
            preload
            className="brand-glow h-10 w-10"
          />
          <span className="font-display text-[27px] font-semibold leading-none text-ink">
            Pulse
          </span>
        </Link>

        <ThemeToggle defaultTheme="classic" />
      </header>

      <main className="relative z-10 flex flex-1 items-center px-4 py-6 sm:px-6 lg:py-10">
        <div className="mx-auto grid w-full max-w-[560px] items-center gap-6 lg:max-w-[1140px] lg:grid-cols-[minmax(0,436px)_minmax(0,1fr)] lg:gap-14">
          <div className="flex w-full justify-center lg:justify-start">
            {children}
          </div>

          <AuthAside />
        </div>
      </main>

      <footer className="relative z-10 pb-6 text-center text-[12px] text-faint">
        © 2026 Pulse
      </footer>
    </div>
  );
}
