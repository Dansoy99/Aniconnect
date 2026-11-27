import { NextRequest } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { deliveries, disputes, inventory, notifications, orderItems, orders, payments } from "@/db/schema";
import { authError, requireUser } from "@/lib/auth";
import { canTransition, nextActions } from "@/lib/orders";
import { audit } from "@/lib/audit";
import { sameOrigin } from "@/lib/security";

const statusSchema = z.object({ status: z.string(), reason: z.string().trim().max(1000).optional() });

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const user = await requireUser();
    const { id } = await params;
    const data = statusSchema.parse(await req.json());
    const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
    if (!order) return Response.json({ error: "Order not found." }, { status: 404 });
    const actor = order.farmerId === user.id ? "farmer" : order.buyerId === user.id ? "buyer" : null;
    if (!actor && user.role !== "admin") return Response.json({ error: "You do not have access to this order." }, { status: 403 });
    const permitted = user.role === "admin" && order.status === "disputed" ? ["completed", "cancelled"] : actor ? nextActions(order.status, actor, order.fulfilmentMethod) : [];
    if (!permitted.includes(data.status) || !canTransition(order.status, data.status)) return Response.json({ error: `This order cannot move from ${order.status} to ${data.status}.` }, { status: 409 });
    if (["rejected", "cancelled", "disputed"].includes(data.status) && !data.reason) return Response.json({ error: "Add a short reason to help the other party understand." }, { status: 400 });

    await db.transaction(async (tx) => {
      const changed = await tx.update(orders).set({ status: data.status, cancellationReason: data.reason, completedAt: data.status === "completed" ? new Date() : order.completedAt, updatedAt: new Date() }).where(and(eq(orders.id, id), eq(orders.status, order.status))).returning({ id: orders.id });
      if (!changed.length) throw new Error("This order changed in another session. Refresh before trying again.");
      if (user.role === "admin" && order.status === "disputed") await tx.update(disputes).set({ status: "resolved", resolution: data.reason || `Order marked ${data.status} by administrator.`, updatedAt: new Date() }).where(eq(disputes.orderId, id));
      if (["rejected", "cancelled"].includes(data.status) && ["pending", "accepted", "preparing"].includes(order.status)) {
        const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, id));
        for (const item of items) {
          if (!item.productId) continue;
          await tx.execute(sql`update inventory set quantity = quantity + ${item.quantity}, updated_at = now() where product_id = ${item.productId}`);
        }
        await tx.update(payments).set({ status: "cancelled", updatedAt: new Date() }).where(eq(payments.orderId, id));
        await tx.update(deliveries).set({ status: "cancelled", updatedAt: new Date() }).where(eq(deliveries.orderId, id));
      }
      if (data.status === "out_for_delivery") await tx.update(deliveries).set({ status: "in_transit", updatedAt: new Date() }).where(eq(deliveries.orderId, id));
      if (data.status === "ready_for_pickup") await tx.update(deliveries).set({ status: "ready", updatedAt: new Date() }).where(eq(deliveries.orderId, id));
      if (data.status === "completed") await tx.update(deliveries).set({ status: "delivered", deliveredAt: new Date(), updatedAt: new Date() }).where(eq(deliveries.orderId, id));
      if (data.status === "disputed") await tx.insert(disputes).values({ orderId: id, openedBy: user.id, reason: data.reason!, status: "open" });
      const recipient = actor === "farmer" ? order.buyerId : order.farmerId;
      await tx.insert(notifications).values({ userId: recipient, type: "order_update", title: `${order.orderNumber}: ${data.status.replaceAll("_", " ")}`, body: data.reason || `The order status was updated by ${actor || "an administrator"}.`, href: "/dashboard" });
    });
    await audit(user.id, `order_${data.status}`, "order", id, { previous: order.status, reason: data.reason });
    return Response.json({ ok: true, status: data.status });
  } catch (error) {
    const response = authError(error);
    if (response) return response;
    return Response.json({ error: error instanceof Error ? error.message : "Unable to update this order." }, { status: 400 });
  }
}
