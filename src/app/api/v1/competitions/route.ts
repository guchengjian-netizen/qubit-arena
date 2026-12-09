import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const items = await db.competition.findMany({
    where: { status: { in: ["PUBLISHED", "REGISTRATION_OPEN", "IN_PROGRESS"] }, visibility: "PUBLIC" },
    select: { id: true, slug: true, title: true, summary: true, status: true, createdAt: true, stages: { orderBy: { sortOrder: "asc" }, select: { id: true, name: true, type: true, startsAt: true, endsAt: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({ data: items });
}
