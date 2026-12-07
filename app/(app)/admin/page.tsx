import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getMaintenanceState } from "@/lib/maintenance";
import { getPostReports } from "@/lib/reports";
import { AdminConsole } from "@/app/components/admin-console";
import { ShieldIcon } from "@/app/components/icons";

export const metadata: Metadata = {
  title: "Админ-панель",
  description: "Управление доступом к Pulse и режимом технических работ.",
};

export const instant = false;

export default async function AdminPage() {
  await connection();

  const user = await getCurrentUser();

  if (!user?.isAdmin) {
    notFound();
  }

  const maintenance = await getMaintenanceState();
  const reports = await getPostReports();

  return (
    <>
      <header className="mb-3.5 px-1">
        <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.18em] text-accent">
          <ShieldIcon size={13} /> Только для админов
        </p>
        <h1 className="mt-1 font-display text-[32px] font-semibold leading-none text-ink sm:text-[36px]">
          Админ-панель
        </h1>
        <p className="mt-1 text-[12.5px] text-muted">
          Управление доступом к сайту и режимом технических работ.
        </p>
      </header>

      <AdminConsole
        active={maintenance.active}
        available={maintenance.available}
        updatedAt={maintenance.updatedAt}
        reports={reports.reports}
        reportsAvailable={reports.available}
      />
    </>
  );
}
