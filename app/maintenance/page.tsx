import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getMaintenanceState } from "@/lib/maintenance";
import { MaintenanceScreen } from "@/app/components/maintenance-screen";

export const metadata: Metadata = {
  title: "Технические работы",
  description: "Pulse временно закрыт на технические работы.",
};

export const instant = false;

export default async function MaintenancePage() {
  await connection();

  const [maintenance, user] = await Promise.all([
    getMaintenanceState(),
    getCurrentUser(),
  ]);

  if (!maintenance.active) {
    redirect("/");
  }

  return <MaintenanceScreen user={user} />;
}
