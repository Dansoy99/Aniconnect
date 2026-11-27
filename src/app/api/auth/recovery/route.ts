import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { and, eq, gt, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { sessions, users, verificationTokens } from "@/db/schema";
import { hashToken, newToken, rateLimit, requestIp, sameOrigin } from "@/lib/security";
import { audit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  if (!rateLimit(`recovery:${requestIp(req)}`, 5, 300000)) return Response.json({ error: "Too many recovery attempts." }, { status: 429 });
  const body = await req.json().catch(() => ({}));
  if (body.action === "request") {
    const parsed = z.object({ email: z.string().email().transform((v) => v.toLowerCase()) }).safeParse(body);
    if (!parsed.success) return Response.json({ error: "Enter a valid email." }, { status: 400 });
    const [user] = await db.select().from(users).where(eq(users.email, parsed.data.email)).limit(1);
    let developmentRecoveryUrl: string | undefined;
    if (user) {
      const token = newToken();
      await db.insert(verificationTokens).values({ userId: user.id, tokenHash: hashToken(token), type: "recovery", expiresAt: new Date(Date.now() + 3600000) });
      if (process.env.NODE_ENV !== "production") developmentRecoveryUrl = `${req.nextUrl.origin}/auth?reset=${token}`;
      await audit(user.id, "password_recovery_requested", "user", user.id);
    }
    return Response.json({ message: "If the account exists, recovery instructions will be sent. No account details are revealed here.", developmentRecoveryUrl });
  }
  const parsed = z.object({ action: z.literal("reset"), token: z.string().min(10), password: z.string().min(10).max(128).regex(/[A-Z]/).regex(/[0-9]/) }).safeParse(body);
  if (!parsed.success) return Response.json({ error: "Use at least 10 characters, one uppercase letter and one number." }, { status: 400 });
  const [record] = await db.select().from(verificationTokens).where(and(eq(verificationTokens.tokenHash, hashToken(parsed.data.token)), eq(verificationTokens.type, "recovery"), gt(verificationTokens.expiresAt, new Date()), isNull(verificationTokens.usedAt))).limit(1);
  if (!record) return Response.json({ error: "Recovery link is invalid or expired." }, { status: 400 });
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, record.userId));
    await tx.update(verificationTokens).set({ usedAt: new Date() }).where(eq(verificationTokens.id, record.id));
    await tx.delete(sessions).where(eq(sessions.userId, record.userId));
  });
  await audit(record.userId, "password_reset", "user", record.userId);
  return Response.json({ message: "Password updated. Sign in with your new password." });
}
