import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { educationalResources } from "@/db/schema";
import { authError, requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { sameOrigin } from "@/lib/security";
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) { if (!sameOrigin(req)) return Response.json({ error: "Invalid origin" }, { status: 403 }); try { const admin = await requireUser(["admin"]); const { id } = await params; const data = z.object({ title: z.string().trim().min(3).max(180), excerpt: z.string().trim().min(10).max(500), content: z.string().trim().min(50), category: z.string().trim().min(2), language: z.enum(["en", "fil", "hil"]), readMinutes: z.coerce.number().int().min(1).max(120), isPublished: z.boolean() }).parse(await req.json()); const [resource] = await db.update(educationalResources).set({ ...data, publishedAt: data.isPublished ? new Date() : null, updatedAt: new Date() }).where(eq(educationalResources.id, id)).returning(); if (!resource) return Response.json({ error: "Resource not found." }, { status: 404 }); await audit(admin.id, "educational_resource_updated", "resource", id, { isPublished: data.isPublished }); return Response.json({ resource, message: "Educational resource updated and audit logged." }); } catch (error) { return authError(error) || Response.json({ error: "Resource could not be updated." }, { status: 400 }); } }
