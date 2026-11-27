import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { farms } from "@/db/schema";
import { authError, requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { sameOrigin } from "@/lib/security";
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) { if (!sameOrigin(req)) return Response.json({ error: "Invalid origin" }, { status: 403 }); try { const user = await requireUser(["farmer"]); const { id } = await params; const data = z.object({ description: z.string().trim().min(10).max(2000), deliveryAvailable: z.boolean(), deliveryFee: z.coerce.number().min(0).max(100000).nullable(), deliveryNotes: z.string().trim().max(1000).optional(), latitude: z.coerce.number().min(-90).max(90).nullable().optional(), longitude: z.coerce.number().min(-180).max(180).nullable().optional() }).parse(await req.json()); if (data.deliveryAvailable && data.deliveryFee === null) return Response.json({ error: "Set an explicit delivery fee or choose pickup only." }, { status: 400 }); const [farm] = await db.update(farms).set({ ...data, deliveryFee: data.deliveryAvailable ? data.deliveryFee?.toFixed(2) : null, latitude: data.latitude?.toString(), longitude: data.longitude?.toString(), updatedAt: new Date() }).where(and(eq(farms.id, id), eq(farms.farmerId, user.id))).returning(); if (!farm) return Response.json({ error: "Farm not found" }, { status: 404 }); await audit(user.id, "farm_updated", "farm", id); return Response.json({ farm }); } catch (error) { return authError(error) || Response.json({ error: "Farm settings could not be saved." }, { status: 400 }); } }
