import { NextRequest } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { authError, requireUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db.select().from(notifications).where(eq(notifications.userId, user.id)).orderBy(desc(notifications.createdAt)).limit(60);
    return Response.json({ notifications: rows });
  } catch (error) { return authError(error) || Response.json({ error: "Unable to load notifications." }, { status: 500 }); }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => ({})) as { id?: string };
    await db.update(notifications).set({ readAt: new Date() }).where(body.id ? and(eq(notifications.id, body.id), eq(notifications.userId, user.id)) : eq(notifications.userId, user.id));
    return Response.json({ ok: true });
  } catch (error) { return authError(error) || Response.json({ error: "Unable to update notifications." }, { status: 500 }); }
}
