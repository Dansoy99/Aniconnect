import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { notifications, quotationOffers, quotations } from "@/db/schema";
import { authError, requireUser } from "@/lib/auth";
import { sameOrigin } from "@/lib/security";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const user = await requireUser(["farmer"]);
    const { id } = await params;
    const data = z.object({ totalPrice: z.coerce.number().positive(), message: z.string().trim().min(10).max(1500), validUntil: z.string().date() }).parse(await req.json());
    const [quote] = await db.select().from(quotations).where(eq(quotations.id, id)).limit(1);
    if (!quote || quote.status !== "open") return Response.json({ error: "This request is no longer open." }, { status: 409 });
    const [offer] = await db.insert(quotationOffers).values({ quotationId: id, farmerId: user.id, totalPrice: data.totalPrice.toFixed(2), message: data.message, validUntil: data.validUntil }).onConflictDoUpdate({ target: [quotationOffers.quotationId, quotationOffers.farmerId], set: { totalPrice: data.totalPrice.toFixed(2), message: data.message, validUntil: data.validUntil, updatedAt: new Date() } }).returning();
    await db.insert(notifications).values({ userId: quote.businessId, type: "quotation_offer", title: `New offer for ${quote.title}`, body: `${user.name} offered ₱${data.totalPrice.toFixed(2)}. Compare scope and validity before accepting.`, href: "/dashboard" });
    return Response.json({ offer }, { status: 201 });
  } catch (error) { return authError(error) || Response.json({ error: "Offer could not be submitted." }, { status: 400 }); }
}
