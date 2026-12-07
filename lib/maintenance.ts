import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import {
  readMaintenanceState,
  type MaintenanceState,
} from "./maintenance-state";

/** Deduplicated per request, so a page and its widgets can call it safely. */
export const getMaintenanceState = cache(
  async (): Promise<MaintenanceState> => {
    if (!isSupabaseConfigured()) {
      return { active: false, updatedAt: null, available: false };
    }

    const supabase = await createClient();

    return readMaintenanceState(supabase);
  },
);
