import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getBadgeCounts } from "@/lib/notifications";

/** Счётчики непрочитанного для колокольчика и пункта «Чаты». */
export async function GET() {
  await connection();

  const user = await getCurrentUser();

  if (!user) {
    return Response.json(
      { error: "unauthorized" },
      { status: 401, headers: { "cache-control": "no-store" } },
    );
  }

  const counts = await getBadgeCounts(user.id);

  return Response.json(counts, {
    headers: { "cache-control": "no-store" },
  });
}
