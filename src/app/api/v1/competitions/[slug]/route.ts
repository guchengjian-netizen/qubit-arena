import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = await db.competition.findFirst({
    where: { slug, status: { in: ["PUBLISHED", "REGISTRATION_OPEN", "IN_PROGRESS", "JUDGING", "COMPLETED"] }, visibility: { in: ["PUBLIC", "UNLISTED"] } },
    select: { id: true, slug: true, title: true, summary: true, description: true, timezone: true, status: true, publishedAt: true, stages: { orderBy: { sortOrder: "asc" }, select: { id: true, name: true, type: true, description: true, startsAt: true, endsAt: true } } },
  });
  if (!item) return NextResponse.json({ error: { code: "NOT_FOUND", message: "赛事不存在" } }, { status: 404 });
  return NextResponse.json({ data: item });
}
