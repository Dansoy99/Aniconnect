import { NextRequest } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { deliveries, notifications, orderItems, orders, payments, quotationItems, quotationOffers, quotations } from "@/db/schema";
import { authError, requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { sameOrigin } from "@/lib/security";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const user = await requireUser(["business"]);
    const { id } = await params;
    const { offerId, paymentMethod } = z.object({ offerId: z.string().uuid(), paymentMethod: z.enum(["bank_transfer", "cash_on_pickup"]).default("bank_transfer") }).parse(await req.json());
    const result = await db.transaction(async (tx) => {
      const [quote] = await tx.select().from(quotations).where(and(eq(quotations.id, id), eq(quotations.businessId, user.id))).limit(1);
      if (!quote || quote.status !== "open") throw new Error("Quotation is unavailable or already accepted.");
      const [offer] = await tx.select().from(quotationOffers).where(and(eq(quotationOffers.id, offerId), eq(quotationOffers.quotationId, id), eq(quotationOffers.status, "submitted"))).limit(1);
      if (!offer || new Date(offer.validUntil) < new Date(new Date().toISOString().slice(0, 10))) throw new Error("This offer is no longer valid.");
      const number = `ANI-RFQ-${Date.now().toString().slice(-8)}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
      const [order] = await tx.insert(orders).values({ orderNumber: number, buyerId: user.id, farmerId: offer.farmerId, status: "accepted", fulfilmentMethod: "farmer_delivery", subtotal: offer.totalPrice, deliveryFee: "0", total: offer.totalPrice, paymentMethod, paymentStatus: "pending", deliveryAddress: quote.deliveryLocation, notes: `Converted from quotation: ${quote.title}. ${quote.notes || ""}` }).returning();
      const items = await tx.select().from(quotationItems).where(eq(quotationItems.quotationId, id));
      // RFQ supply is not listing inventory. Items retain the agreed scope and the
      // total is stored as a separate line so quantities are not falsely deducted.
      for (const item of items) await tx.insert(orderItems).values({ orderId: order.id, productName: item.productName, quantity: item.quantity, unit: item.unit, unitPrice: "0", subtotal: "0" });
      await tx.insert(orderItems).values({ orderId: order.id, productName: "Agreed quotation total (scope above)", quantity: "1", unit: "lot", unitPrice: offer.totalPrice, subtotal: offer.totalPrice });
      await tx.insert(payments).values({ orderId: order.id, provider: "manual", method: paymentMethod, status: "pending", amount: offer.totalPrice });
      await tx.insert(deliveries).values({ orderId: order.id, method: "farmer_delivery", status: "not_started", address: quote.deliveryLocation, fee: "0" });
      await tx.update(quotations).set({ status: "accepted", acceptedOfferId: offer.id, updatedAt: new Date() }).where(eq(quotations.id, id));
      await tx.update(quotationOffers).set({ status: "accepted", updatedAt: new Date() }).where(eq(quotationOffers.id, offer.id));
      await tx.update(quotationOffers).set({ status: "declined", updatedAt: new Date() }).where(and(eq(quotationOffers.quotationId, id), ne(quotationOffers.id, offer.id)));
      await tx.insert(notifications).values({ userId: offer.farmerId, type: "quotation_accepted", title: `Offer accepted: ${number}`, body: `${user.name} accepted your offer. The order begins in Accepted status; arrange delivery and payment directly.`, href: "/dashboard" });
      return order;
    });
    await audit(user.id, "quotation_accepted", "quotation", id, { orderId: result.id, offerId });
    return Response.json({ order: result, message: "Offer accepted and converted into an order. No payment has been collected." }, { status: 201 });
  } catch (error) { return authError(error) || Response.json({ error: error instanceof Error ? error.message : "Unable to accept offer." }, { status: 400 }); }
}
