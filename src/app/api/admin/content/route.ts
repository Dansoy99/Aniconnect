import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { announcements, categories, educationalResources, marketPrices } from "@/db/schema";
import { authError, requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { sameOrigin } from "@/lib/security";
import { slugify } from "@/lib/utils";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const admin = await requireUser(["admin"]); const body = await req.json();
    if (body.kind === "price") {
      const data = z.object({ productName: z.string().trim().min(2).max(120), province: z.string().trim().min(2), municipality: z.string().trim().min(2), price: z.coerce.number().positive(), unit: z.string().trim().min(1), sourceName: z.string().trim().min(3), sourceUrl: z.string().url(), notes: z.string().trim().max(1000).optional(), recordedAt: z.string().datetime().optional() }).parse(body);
      const [row] = await db.insert(marketPrices).values({ ...data, price: data.price.toFixed(2), sourceType: "external_verified", verifiedBy: admin.id, recordedAt: data.recordedAt ? new Date(data.recordedAt) : new Date() }).returning();
      await audit(admin.id, "verified_reference_price_created", "market_price", row.id, { sourceName: data.sourceName, sourceUrl: data.sourceUrl }); return Response.json({ row }, { status: 201 });
    }
    if (body.kind === "resource") {
      const data = z.object({ title: z.string().trim().min(3).max(180), excerpt: z.string().trim().min(10).max(500), content: z.string().trim().min(50), category: z.string().trim().min(2), language: z.enum(["en", "fil", "hil"]).default("en"), readMinutes: z.coerce.number().int().min(1).max(120).default(5), isPublished: z.boolean().default(true) }).parse(body);
      const [row] = await db.insert(educationalResources).values({ ...data, slug: `${slugify(data.title)}-${crypto.randomUUID().slice(0, 6)}`, authorId: admin.id, publishedAt: data.isPublished ? new Date() : null }).returning();
      await audit(admin.id, "educational_resource_created", "resource", row.id); return Response.json({ row }, { status: 201 });
    }
    if (body.kind === "announcement") {
      const data = z.object({ title: z.string().trim().min(3).max(180), body: z.string().trim().min(5).max(2000), audience: z.enum(["all", "farmer", "buyer", "business"]).default("all") }).parse(body);
      const [row] = await db.insert(announcements).values({ ...data, body: data.body, authorId: admin.id }).returning(); await audit(admin.id, "announcement_created", "announcement", row.id); return Response.json({ row }, { status: 201 });
    }
    if (body.kind === "category") {
      const data = z.object({ name: z.string().trim().min(2).max(80), description: z.string().trim().min(5).max(500) }).parse(body);
      const [row] = await db.insert(categories).values({ ...data, slug: slugify(data.name) }).returning(); await audit(admin.id, "category_created", "category", row.id); return Response.json({ row }, { status: 201 });
    }
    return Response.json({ error: "Unknown content type." }, { status: 400 });
  } catch (error) { return authError(error) || Response.json({ error: "Content could not be saved. Check all required fields and source URLs." }, { status: 400 }); }
}
