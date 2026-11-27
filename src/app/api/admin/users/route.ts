import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { authError, requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { sameOrigin } from "@/lib/security";

export async function PATCH(req: NextRequest) {
  if (!sameOrigin(req)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const admin = await requireUser(["admin"]);
    const data = z.object({ userId: z.string().uuid(), status: z.enum(["active", "suspended"]), reason: z.string().trim().min(5).max(1000) }).parse(await req.json());
    if (data.userId === admin.id) return Response.json({ error: "You cannot suspend your own account." }, { status: 400 });
    const [updated] = await db.update(users).set({ status: data.status, updatedAt: new Date() }).where(eq(users.id, data.userId)).returning({ id: users.id });
    if (!updated) return Response.json({ error: "User not found." }, { status: 404 });
    if (data.status === "suspended") await db.delete(sessions).where(eq(sessions.userId, data.userId));
    await audit(admin.id, `user_${data.status}`, "user", data.userId, { reason: data.reason });
    return Response.json({ ok: true });
  } catch (error) { return authError(error) || Response.json({ error: "Account status could not be changed." }, { status: 400 }); }
}
