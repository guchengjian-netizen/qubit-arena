import { NextRequest, NextResponse } from "next/server";

const attempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 12;

export function middleware(request: NextRequest) {
  if (!request.nextUrl.pathname.startsWith("/api/v1/auth/")) return NextResponse.next();
  const key = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const now = Date.now();
  const current = attempts.get(key);
  if (!current || current.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return NextResponse.next();
  }
  if (current.count >= MAX_ATTEMPTS) {
    return NextResponse.json({ error: { code: "RATE_LIMITED", message: "请求过于频繁，请稍后再试" } }, { status: 429 });
  }
  current.count += 1;
  return NextResponse.next();
}

export const config = { matcher: ["/api/v1/auth/:path*"] };
