import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { reports } from "@/db/schema";
import { authError, requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { sameOrigin } from "@/lib/security";
export async function POST(req: NextRequest) { if (!sameOrigin(req)) return Response.json({ error: "Invalid origin" }, { status: 403 }); try { const user = await requireUser(); const data = z.object({ productId: z.string().uuid().optional(), reason: z.string().trim().min(3).max(120), details: z.string().trim().min(10).max(2000) }).parse(await req.json()); const [row] = await db.insert(reports).values({ reporterId: user.id, ...data }).returning(); return Response.json({ report: row }, { status: 201 }); } catch (error) { return authError(error) || Response.json({ error: "Report could not be submitted." }, { status: 400 }); } }
export async function PATCH(req: NextRequest) { if (!sameOrigin(req)) return Response.json({ error: "Invalid origin" }, { status: 403 }); try { const admin = await requireUser(["admin"]); const data = z.object({ id: z.string().uuid(), status: z.enum(["resolved", "dismissed"]), resolution: z.string().trim().min(5).max(2000) }).parse(await req.json()); await db.update(reports).set({ status: data.status, resolution: data.resolution, updatedAt: new Date() }).where(eq(reports.id, data.id)); await audit(admin.id, `report_${data.status}`, "report", data.id, { resolution: data.resolution }); return Response.json({ ok: true }); } catch (error) { return authError(error) || Response.json({ error: "Report could not be updated." }, { status: 400 }); } }
