import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { SpookyBackdrop } from "./components/spooky-backdrop";
import { ThemeScript } from "./components/theme-script";
import { UiRuntime } from "./components/ui-runtime";
import { UiScript } from "./components/ui-script";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "cyrillic"],
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Pulse — социальная сеть",
    template: "%s — Pulse",
  },
  description: "Pulse — тёмная социальная сеть, где бьётся жизнь.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ru"
      className={`${inter.variable} ${cormorant.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full font-sans text-ink">
        <SpookyBackdrop />
        <ThemeScript />
        <UiScript />
        <UiRuntime />
        {children}
      </body>
    </html>
  );
}
