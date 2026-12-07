"use client";

import { useServerInsertedHTML } from "next/navigation";

const uiScript = `
try {
  var raw = localStorage.getItem("pulse-ui");
  if (raw) {
    var stored = JSON.parse(raw);
    var settings = stored && stored.settings;
    var vars = stored && stored.vars;
    if (settings && vars) {
      var root = document.documentElement;
      if (settings.background && settings.background !== "theme") {
        root.setAttribute("data-ui-bg", "on");
      }
      if (settings.glass) {
        root.setAttribute("data-ui-glass", "on");
      }
      if (settings.backgroundImage) {
        root.setAttribute("data-ui-img", "on");
      }
      if (settings.chatBackgroundImage) {
        root.setAttribute("data-ui-chat-img", "on");
      }
      for (var key in vars) {
        if (Object.prototype.hasOwnProperty.call(vars, key)) {
          root.style.setProperty(key, vars[key]);
        }
      }
    }
  }
} catch (error) {}
`;

/** Применяет сохранённое оформление до первой отрисовки. */
export function UiScript() {
  useServerInsertedHTML(() => (
    <script
      id="pulse-ui-bootstrap"
      dangerouslySetInnerHTML={{ __html: uiScript }}
    />
  ));

  return null;
}
