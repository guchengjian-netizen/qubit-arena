import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "请先登录" } }, { status: 401 });
  const data = await db.competition.findMany({
    where: { memberships: { some: { userId, role: { in: ["OWNER", "ADMIN", "OPERATOR"] } } } },
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, slug: true, summary: true, description: true, status: true, updatedAt: true },
  });
  return NextResponse.json({ data });
}
