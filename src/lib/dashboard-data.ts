import "server-only";
import { alias } from "drizzle-orm/pg-core";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { notifications, orderItems, orders, quotationItems, quotationOffers, quotations, users } from "@/db/schema";
import type { DashboardOrder, Notice } from "@/components/dashboard/types";

export async function dashboardOrders(userId: string, role: string): Promise<DashboardOrder[]> {
  const buyer = alias(users, "buyer"); const farmer = alias(users, "farmer");
  const condition = role === "admin" ? undefined : role === "farmer" ? eq(orders.farmerId, userId) : eq(orders.buyerId, userId);
  const rows = await db.select({ order: orders, buyerName: buyer.name, farmerName: farmer.name }).from(orders).innerJoin(buyer, eq(buyer.id, orders.buyerId)).innerJoin(farmer, eq(farmer.id, orders.farmerId)).where(condition).orderBy(desc(orders.createdAt)).limit(100);
  const ids = rows.map((r) => r.order.id); const items = ids.length ? await db.select().from(orderItems).where(inArray(orderItems.orderId, ids)) : [];
  return rows.map(({ order, buyerName, farmerName }) => ({ id: order.id, orderNumber: order.orderNumber, buyerId: order.buyerId, farmerId: order.farmerId, buyerName, farmerName, status: order.status, fulfilmentMethod: order.fulfilmentMethod, subtotal: order.subtotal, deliveryFee: order.deliveryFee, total: order.total, paymentMethod: order.paymentMethod, paymentStatus: order.paymentStatus, deliveryAddress: order.deliveryAddress, notes: order.notes, createdAt: order.createdAt.toISOString(), completedAt: order.completedAt?.toISOString() || null, isDemo: order.orderNumber.includes("DEMO"), items: items.filter((item) => item.orderId === order.id).map((item) => ({ id: item.id, productName: item.productName, quantity: item.quantity, unit: item.unit, unitPrice: item.unitPrice, subtotal: item.subtotal })) }));
}

export async function dashboardNotifications(userId: string): Promise<Notice[]> {
  const rows = await db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(50);
  return rows.map((n) => ({ id: n.id, type: n.type, title: n.title, body: n.body, href: n.href, readAt: n.readAt?.toISOString() || null, createdAt: n.createdAt.toISOString() }));
}

export async function openFarmerQuotations() {
  const rows = await db.select().from(quotations).where(eq(quotations.status, "open")).orderBy(desc(quotations.createdAt)).limit(30);
  const ids = rows.map((r) => r.id); const items = ids.length ? await db.select().from(quotationItems).where(inArray(quotationItems.quotationId, ids)) : [];
  return rows.map((q) => ({ id: q.id, title: q.title, notes: q.notes, targetDeliveryDate: q.targetDeliveryDate, deliveryLocation: q.deliveryLocation, items: items.filter((i) => i.quotationId === q.id).map((i) => ({ id: i.id, productName: i.productName, quantity: i.quantity, unit: i.unit, targetPrice: i.targetPrice })) }));
}

export async function businessQuotations(userId: string) {
  const rows = await db.select().from(quotations).where(eq(quotations.businessId, userId)).orderBy(desc(quotations.createdAt)).limit(30);
  const ids = rows.map((r) => r.id);
  const [items, offers] = await Promise.all([ids.length ? db.select().from(quotationItems).where(inArray(quotationItems.quotationId, ids)) : [], ids.length ? db.select({ offer: quotationOffers, farmerName: users.name }).from(quotationOffers).innerJoin(users, eq(users.id, quotationOffers.farmerId)).where(inArray(quotationOffers.quotationId, ids)) : []]);
  return rows.map((q) => ({ id: q.id, title: q.title, notes: q.notes, status: q.status, targetDeliveryDate: q.targetDeliveryDate, deliveryLocation: q.deliveryLocation, recurrence: q.recurrence, acceptedOfferId: q.acceptedOfferId, items: items.filter((i) => i.quotationId === q.id).map((i) => ({ id: i.id, productName: i.productName, quantity: i.quantity, unit: i.unit, targetPrice: i.targetPrice })), offers: offers.filter((o) => o.offer.quotationId === q.id).map((o) => ({ id: o.offer.id, farmerId: o.offer.farmerId, farmerName: o.farmerName, totalPrice: o.offer.totalPrice, message: o.offer.message, status: o.offer.status, validUntil: o.offer.validUntil })) }));
}

export function sixMonthChart(orders: DashboardOrder[]) {
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (5 - i)); return { key: d.toISOString().slice(0, 7), month: d.toLocaleString("en", { month: "short" }), sales: 0, orders: 0 }; });
  orders.forEach((order) => { const bucket = months.find((m) => m.key === order.createdAt.slice(0, 7)); if (bucket) { bucket.orders++; if (order.status === "completed") bucket.sales += Number(order.total); } });
  return months.map(({ month, sales, orders }) => ({ month, sales, orders }));
}
