"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  DEFAULT_UI_SETTINGS,
  UI_MANAGED_VARS,
  UI_STORAGE_KEY,
  buildUiProfile,
  isImageDataUrl,
  loadSlots,
  loadStoredProfile,
  slotsStorageKey,
  type UiProfile,
  type UiSettings,
  type UiSlot,
} from "@/lib/ui-settings";

const CHANGE_EVENT = "pulse-ui-change";
const SLOTS_EVENT = "pulse-ui-slots-change";

const DEFAULT_PROFILE = buildUiProfile(DEFAULT_UI_SETTINGS);
const EMPTY_SLOTS: UiSlot[] = [null, null, null];

let cachedProfile: UiProfile | null = null;
const slotsCache = new Map<string, UiSlot[]>();

function readProfile(): UiProfile {
  if (!cachedProfile) {
    cachedProfile = loadStoredProfile() ?? DEFAULT_PROFILE;
  }

  return cachedProfile;
}

function subscribe(onChange: () => void) {
  function handleStorage() {
    cachedProfile = null;
    slotsCache.clear();
    onChange();
  }

  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener(SLOTS_EVENT, onChange);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener(SLOTS_EVENT, onChange);
    window.removeEventListener("storage", handleStorage);
  };
}

export function useUiProfile(): UiProfile {
  return useSyncExternalStore(subscribe, readProfile, () => DEFAULT_PROFILE);
}

function subscribeSlots(onChange: () => void) {
  function handleStorage() {
    slotsCache.clear();
    onChange();
  }

  window.addEventListener(SLOTS_EVENT, onChange);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(SLOTS_EVENT, onChange);
    window.removeEventListener("storage", handleStorage);
  };
}

function readSlots(userId: string): UiSlot[] {
  const key = slotsStorageKey(userId);
  const cached = slotsCache.get(key);

  if (cached) {
    return cached;
  }

  const slots = loadSlots(userId);
  slotsCache.set(key, slots);

  return slots;
}

export function useUiSlots(userId: string): UiSlot[] {
  const getSnapshot = useCallback(() => readSlots(userId), [userId]);
  const getServerSnapshot = useCallback(() => EMPTY_SLOTS, []);

  return useSyncExternalStore(subscribeSlots, getSnapshot, getServerSnapshot);
}

/** Применяет профиль к документу: CSS-переменные и режимы стекла/фона. */
export function applyUiProfile(profile: UiProfile): void {
  if (typeof document === "undefined") {
    return;
  }

  const root = document.documentElement;
  const { settings, vars } = profile;

  if (settings.background !== "theme") {
    root.dataset.uiBg = "on";
  } else {
    delete root.dataset.uiBg;
  }

  if (settings.glass) {
    root.dataset.uiGlass = "on";
  } else {
    delete root.dataset.uiGlass;
  }

  if (isImageDataUrl(settings.backgroundImage)) {
    root.dataset.uiImg = "on";
  } else {
    delete root.dataset.uiImg;
  }

  if (isImageDataUrl(settings.chatBackgroundImage)) {
    root.dataset.uiChatImg = "on";
  } else {
    delete root.dataset.uiChatImg;
  }

  for (const key of UI_MANAGED_VARS) {
    if (key in vars) {
      root.style.setProperty(key, vars[key]);
    } else {
      root.style.removeProperty(key);
    }
  }
}

export function saveUiSettings(settings: UiSettings): void {
  const profile = buildUiProfile(settings);

  cachedProfile = profile;

  try {
    window.localStorage.setItem(UI_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Storage can be unavailable in private mode; settings stay for the session.
  }

  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function saveUiProfile(profile: UiProfile): void {
  cachedProfile = profile;

  try {
    window.localStorage.setItem(UI_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore unavailable storage.
  }

  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/**
 * Патчит текущие настройки: берёт актуальный профиль из кэша, поэтому два
 * изменения подряд не затирают друг друга устаревшим состоянием рендера.
 */
export function updateUiSettings(partial: Partial<UiSettings>): void {
  saveUiSettings({ ...readProfile().settings, ...partial });
}

export function resetUiSettings(): void {
  cachedProfile = DEFAULT_PROFILE;

  try {
    window.localStorage.removeItem(UI_STORAGE_KEY);
  } catch {
    // Ignore unavailable storage.
  }

  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function saveSlots(userId: string, slots: UiSlot[]): boolean {
  const key = slotsStorageKey(userId);
  let saved = true;

  try {
    window.localStorage.setItem(key, JSON.stringify(slots));
  } catch {
    // Картинки фона весят много: в переполненное хранилище слот не влезет.
    saved = false;
  }

  if (saved) {
    slotsCache.set(key, slots);
  }

  window.dispatchEvent(new Event(SLOTS_EVENT));

  return saved;
}
