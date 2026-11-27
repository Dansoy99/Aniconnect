import { NextRequest } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { farms, harvestForecasts, users } from "@/db/schema";
import { authError, requireUser } from "@/lib/auth";
import { sameOrigin } from "@/lib/security";

const forecastSchema = z.object({ farmId: z.string().uuid(), productName: z.string().trim().min(2).max(120), categoryId: z.string().uuid().optional(), quantity: z.coerce.number().positive(), unit: z.string().trim().min(1).max(20), expectedHarvestDate: z.string().date(), expectedPrice: z.coerce.number().nonnegative(), status: z.enum(["planned", "growing", "ready", "closed"]).default("planned") });

export async function GET() {
  const rows = await db.select({ forecast: harvestForecasts, farmerName: users.name, municipality: farms.municipality, province: farms.province, barangay: farms.barangay, farmName: farms.name }).from(harvestForecasts).innerJoin(users, eq(users.id, harvestForecasts.farmerId)).innerJoin(farms, eq(farms.id, harvestForecasts.farmId)).orderBy(asc(harvestForecasts.expectedHarvestDate)).limit(100);
  return Response.json({ harvests: rows });
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const user = await requireUser(["farmer"]);
    const data = forecastSchema.parse(await req.json());
    const [farm] = await db.select().from(farms).where(eq(farms.id, data.farmId)).limit(1);
    if (!farm || farm.farmerId !== user.id) return Response.json({ error: "Farm not found." }, { status: 404 });
    const [forecast] = await db.insert(harvestForecasts).values({ ...data, quantity: data.quantity.toFixed(2), expectedPrice: data.expectedPrice.toFixed(2), farmerId: user.id, isDemo: user.isDemo }).returning();
    return Response.json({ forecast }, { status: 201 });
  } catch (error) { return authError(error) || Response.json({ error: "Check the expected harvest details." }, { status: 400 }); }
}
