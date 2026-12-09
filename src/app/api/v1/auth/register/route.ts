import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { setSession } from "@/lib/auth";

const schema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(12).max(128),
  displayName: z.string().trim().min(1).max(80),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "请检查邮箱、密码和昵称" } }, { status: 400 });
  const email = parsed.data.email.toLowerCase();
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  try {
    const user = await db.user.create({
      data: { email, passwordHash, displayName: parsed.data.displayName },
      select: { id: true, email: true, displayName: true },
    });
    await setSession(user.id);
    return NextResponse.json({ data: user }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: { code: "CONFLICT", message: "该邮箱已注册" } }, { status: 409 });
    }
    return NextResponse.json({ error: { code: "INTERNAL_ERROR", message: "暂时无法创建账号" } }, { status: 500 });
  }
}
