import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export type MaintenanceState = {
  active: boolean;
  updatedAt: string | null;
  available: boolean;
};

/**
 * Reads the global app settings row. Missing table or row means the app keeps
 * working normally: maintenance mode is an opt-in feature, not a requirement.
 */
export async function readMaintenanceState(
  supabase: SupabaseClient<Database>,
): Promise<MaintenanceState> {
  try {
    const { data, error } = await supabase
      .from("app_settings")
      .select("maintenance_mode, updated_at")
      .eq("id", true)
      .maybeSingle();

    if (error || !data) {
      return { active: false, updatedAt: null, available: false };
    }

    return {
      active: Boolean(data.maintenance_mode),
      updatedAt: data.updated_at,
      available: true,
    };
  } catch {
    return { active: false, updatedAt: null, available: false };
  }
}

/** Admins are the only profiles allowed through while maintenance is on. */
export async function readIsAdmin(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<boolean> {
  try {
    const { data } = await supabase
      .from("profiles")
      .select("is_admin")
      .eq("id", userId)
      .maybeSingle();

    return Boolean(data?.is_admin);
  } catch {
    return false;
  }
}
