import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { harvestForecasts, harvestInterests, notifications } from "@/db/schema";
import { authError, requireUser } from "@/lib/auth";
import { sameOrigin } from "@/lib/security";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const user = await requireUser(["buyer", "business"]);
    const { id } = await params;
    const data = z.object({ quantity: z.coerce.number().positive(), message: z.string().trim().max(1000).optional() }).parse(await req.json());
    const [forecast] = await db.select().from(harvestForecasts).where(eq(harvestForecasts.id, id)).limit(1);
    if (!forecast || forecast.status === "closed") return Response.json({ error: "This forecast is not accepting interest." }, { status: 404 });
    const [interest] = await db.insert(harvestInterests).values({ forecastId: id, buyerId: user.id, quantity: data.quantity.toFixed(2), message: data.message }).onConflictDoUpdate({ target: [harvestInterests.forecastId, harvestInterests.buyerId], set: { quantity: data.quantity.toFixed(2), message: data.message } }).returning();
    await db.insert(notifications).values({ userId: forecast.farmerId, type: "harvest_interest", title: `Interest in ${forecast.productName}`, body: `${user.name} expressed non-binding interest in ${data.quantity} ${forecast.unit}. This is not yet an order.`, href: "/dashboard" });
    return Response.json({ interest, message: "Interest shared with the farmer. This is not a reservation or confirmed order." }, { status: 201 });
  } catch (error) { return authError(error) || Response.json({ error: "Interest could not be recorded." }, { status: 400 }); }
}
