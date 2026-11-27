import { NextRequest } from "next/server";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { users, verificationTokens } from "@/db/schema";
import { hashToken } from "@/lib/security";
import { audit } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") || "";
  const [record] = await db.select().from(verificationTokens).where(and(eq(verificationTokens.tokenHash, hashToken(token)), eq(verificationTokens.type, "email"), gt(verificationTokens.expiresAt, new Date()), isNull(verificationTokens.usedAt))).limit(1);
  if (!record) return Response.json({ error: "This verification link is invalid or expired." }, { status: 400 });
  await db.transaction(async (tx) => {
    await tx.update(users).set({ emailVerifiedAt: new Date(), updatedAt: new Date() }).where(eq(users.id, record.userId));
    await tx.update(verificationTokens).set({ usedAt: new Date() }).where(eq(verificationTokens.id, record.id));
  });
  await audit(record.userId, "email_verified", "user", record.userId);
  return Response.redirect(new URL("/auth?verified=1", req.nextUrl.origin));
}
