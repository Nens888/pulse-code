"use client";

import { useEffect } from "react";
import { applyUiProfile, useUiProfile } from "./ui-settings-store";

/** Держит CSS-переменные оформления в актуальном состоянии. */
export function UiRuntime() {
  const profile = useUiProfile();

  useEffect(() => {
    applyUiProfile(profile);
  }, [profile]);

  return null;
}
