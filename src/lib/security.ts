import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function newToken() {
  return randomBytes(32).toString("base64url");
}

export function safeEqual(a: string, b: string) {
  const aa = Buffer.from(a);
  const bb = Buffer.from(b);
  return aa.length === bb.length && timingSafeEqual(aa, bb);
}

const buckets = new Map<string, { count: number; resetAt: number }>();
export function rateLimit(key: string, limit = 30, windowMs = 60_000) {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  current.count += 1;
  return current.count <= limit;
}

export function requestIp(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

export function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const protocol = req.headers.get("x-forwarded-proto") || req.nextUrl.protocol.replace(":", "");
  const requestOrigin = host ? `${protocol}://${host}` : req.nextUrl.origin;
  return origin === requestOrigin || origin === req.nextUrl.origin || origin === process.env.APP_URL;
}

export function cleanText(value: string, max = 2000) {
  return value.replace(/[<>]/g, "").replace(/\u0000/g, "").trim().slice(0, max);
}
