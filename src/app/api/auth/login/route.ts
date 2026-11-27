import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { loginSchema } from "@/lib/validation";
import { createSession } from "@/lib/auth";
import { rateLimit, requestIp, sameOrigin } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  if (!rateLimit(`login:${requestIp(req)}`, 10, 300000)) return Response.json({ error: "Too many sign-in attempts. Wait five minutes." }, { status: 429 });
  try {
    const data = loginSchema.parse(await req.json());
    const [user] = await db.select().from(users).where(andActive(data.email)).limit(1);
    // Same generic response for unknown email, bad password and suspended account.
    if (!user || user.status !== "active" || !(await bcrypt.compare(data.password, user.passwordHash))) {
      return Response.json({ error: "Email or password is incorrect, or the account is unavailable." }, { status: 401 });
    }
    await createSession(user.id);
    return Response.json({ user: { id: user.id, name: user.name, role: user.role, emailVerified: !!user.emailVerifiedAt } });
  } catch {
    return Response.json({ error: "Enter a valid email and password." }, { status: 400 });
  }
}

function andActive(email: string) {
  return and(eq(users.email, email), isNull(users.deletedAt));
}
