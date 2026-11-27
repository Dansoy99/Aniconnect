import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { orderLabel, peso, shortDate } from "@/lib/utils";

function escape(value: unknown) { return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[char]!); }
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser(); if (!user) return new Response("Sign in required", { status: 401 });
  const { id } = await params; const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!order || ![order.buyerId, order.farmerId].includes(user.id) && user.role !== "admin") return new Response("Receipt not found", { status: 404 });
  const [items, buyer, farmer] = await Promise.all([db.select().from(orderItems).where(eq(orderItems.orderId, id)), db.select({ name: users.name }).from(users).where(eq(users.id, order.buyerId)).limit(1), db.select({ name: users.name }).from(users).where(eq(users.id, order.farmerId)).limit(1)]);
  const demo = order.orderNumber.includes("DEMO");
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escape(order.orderNumber)} receipt</title><style>body{font:14px system-ui;color:#173e2c;max-width:800px;margin:40px auto;padding:24px}h1{font:42px Georgia}table{width:100%;border-collapse:collapse;margin:28px 0}td,th{padding:12px;border-bottom:1px solid #ddd;text-align:left}td:last-child,th:last-child{text-align:right}.demo{background:#fff4cc;padding:14px}.total{font-size:24px;font-weight:bold}@media print{button{display:none}}</style></head><body><button onclick="print()">Print / Save as PDF</button><h1>AniConnect</h1><p>From Filipino Farms to Every Filipino Table.</p>${demo ? '<p class="demo"><strong>FICTIONAL DEMO RECEIPT</strong><br>No real transaction or payment occurred.</p>' : ""}<h2>Order receipt ${escape(order.orderNumber)}</h2><p>Issued ${escape(shortDate(order.createdAt))} · Status ${escape(orderLabel(order.status))}</p><p>Buyer: ${escape(buyer[0]?.name)}<br>Farmer: ${escape(farmer[0]?.name)}<br>Fulfilment: ${escape(order.fulfilmentMethod)}<br>Payment: ${escape(order.paymentMethod)} — ${escape(order.paymentStatus)}</p><table><thead><tr><th>Item</th><th>Quantity</th><th>Unit price</th><th>Subtotal</th></tr></thead><tbody>${items.map((item) => `<tr><td>${escape(item.productName)}</td><td>${escape(item.quantity)} ${escape(item.unit)}</td><td>${escape(peso(item.unitPrice))}</td><td>${escape(peso(item.subtotal))}</td></tr>`).join("")}</tbody></table><p>Produce subtotal: ${escape(peso(order.subtotal))}<br>Delivery fee: ${escape(peso(order.deliveryFee))}</p><p class="total">Total: ${escape(peso(order.total))}</p><p>This receipt records the order state in AniConnect. It is not proof of electronic payment. Payment is marked settled only after manual reconciliation or a verified gateway webhook.</p><script>if(new URLSearchParams(location.search).has('print'))print()</script></body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Content-Disposition": `inline; filename="${order.orderNumber}-receipt.html"`, "Cache-Control": "private, no-store" } });
}
