"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

function subscribe() {
  return () => {};
}

function getSnapshot() {
  return document.body;
}

function getServerSnapshot() {
  return null;
}

/**
 * Рендерит детей прямо в `document.body`.
 *
 * Нужно для всплывающих меню и модальных окон: `.ui-surface` в режиме стекла
 * получает `backdrop-filter`, а он делает плашку containing block — тогда
 * `position: fixed` внутри неё считается от плашки и обрезается `overflow`.
 */
export function Portal({ children }: { children: ReactNode }) {
  const target = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (!target) {
    return null;
  }

  return createPortal(children, target);
}
