"use client";

import { useServerInsertedHTML } from "next/navigation";

const themeScript = `
try {
  var theme = localStorage.getItem("pulse-theme");
  if (theme === "midnight") {
    theme = "classic";
  }
  if (theme === "classic" || theme === "halloween") {
    document.documentElement.dataset.theme = theme;
  }
} catch (error) {}
`;

/**
 * Applies the saved theme before hydration without rendering a <script> on the
 * client. `useServerInsertedHTML` adds it to the server-rendered document only,
 * which avoids React's "script inside a component" warning.
 */
export function ThemeScript() {
  useServerInsertedHTML(() => (
    <script
      id="pulse-theme-bootstrap"
      dangerouslySetInnerHTML={{ __html: themeScript }}
    />
  ));

  return null;
}
