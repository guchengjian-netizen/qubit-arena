import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "请先登录" } }, { status: 401 });
  const user = await db.user.findUnique({ where: { id: userId }, select: { id: true, email: true, displayName: true, createdAt: true } });
  if (!user) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "会话已失效" } }, { status: 401 });
  return NextResponse.json({ data: user });
}
