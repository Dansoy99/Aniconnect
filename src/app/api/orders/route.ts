import { NextRequest } from "next/server";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { deliveries, farms, inventory, notifications, orderItems, orders, payments, products } from "@/db/schema";
import { authError, getCurrentUser, requireUser } from "@/lib/auth";
import { checkoutSchema } from "@/lib/validation";
import { allowedCheckoutMethods, createPaymentIntent, type PaymentMethod } from "@/lib/payments";
import { audit } from "@/lib/audit";
import { rateLimit, requestIp, sameOrigin } from "@/lib/security";

export async function GET() {
  try {
    const user = await requireUser();
    const condition = user.role === "admin" ? undefined : user.role === "farmer" ? eq(orders.farmerId, user.id) : eq(orders.buyerId, user.id);
    const rows = await db.select().from(orders).where(condition).orderBy(desc(orders.createdAt)).limit(100);
    const ids = rows.map((row) => row.id);
    const items = ids.length ? await db.select().from(orderItems).where(inArray(orderItems.orderId, ids)) : [];
    return Response.json({ orders: rows.map((order) => ({ ...order, items: items.filter((item) => item.orderId === order.id) })) });
  } catch (error) {
    return authError(error) || Response.json({ error: "Unable to load orders." }, { status: 500 });
  }
}

type LockedProduct = { id: string; name: string; farmerId: string; farmId: string; price: string; unit: string; status: string; quantity: string; deliveryAvailable: boolean; deliveryFee: string | null };

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  if (!rateLimit(`checkout:${requestIp(req)}`, 12, 60000)) return Response.json({ error: "Too many checkout attempts." }, { status: 429 });
  try {
    const user = await requireUser(["buyer", "business"]);
    const data = checkoutSchema.parse(await req.json());
    if (!allowedCheckoutMethods().includes(data.paymentMethod)) {
      const intent = await createPaymentIntent(data.paymentMethod as PaymentMethod, "not-created");
      return Response.json({ error: intent.message }, { status: 422 });
    }
    if (data.paymentMethod === "cash_on_pickup" && data.fulfilmentMethod !== "pickup") return Response.json({ error: "Cash on pickup is only available for farm pickup." }, { status: 400 });
    if (data.fulfilmentMethod === "farmer_delivery" && !data.deliveryAddress) return Response.json({ error: "Enter a delivery address." }, { status: 400 });

    const merged = new Map<string, number>();
    for (const item of data.items) merged.set(item.productId, (merged.get(item.productId) || 0) + item.quantity);
    const sorted = [...merged.entries()].sort(([a], [b]) => a.localeCompare(b));

    const created = await db.transaction(async (tx) => {
      const locked = new Map<string, LockedProduct>();
      for (const [productId, requested] of sorted) {
        await tx.execute(sql`select id from inventory where product_id = ${productId} for update`);
        const [row] = await tx.select({ id: products.id, name: products.name, farmerId: products.farmerId, farmId: products.farmId, price: products.price, unit: products.unit, status: products.status, quantity: inventory.quantity, deliveryAvailable: farms.deliveryAvailable, deliveryFee: farms.deliveryFee })
          .from(products).innerJoin(inventory, eq(inventory.productId, products.id)).innerJoin(farms, eq(farms.id, products.farmId)).where(eq(products.id, productId)).limit(1);
        if (!row || row.status !== "active") throw new Error("A product is no longer available. Refresh your cart.");
        if (Number(row.quantity) < requested) throw new Error(`${row.name}: only ${row.quantity} ${row.unit} available.`);
        locked.set(productId, row as LockedProduct);
      }
      const groups = new Map<string, { product: LockedProduct; quantity: number }[]>();
      for (const [productId, quantity] of sorted) {
        const product = locked.get(productId)!;
        const group = groups.get(product.farmerId) || [];
        group.push({ product, quantity });
        groups.set(product.farmerId, group);
      }
      const output: { id: string; orderNumber: string }[] = [];
      for (const [farmerId, lines] of groups) {
        if (data.fulfilmentMethod === "farmer_delivery" && lines.some((line) => !line.product.deliveryAvailable)) throw new Error(`${lines.find((line) => !line.product.deliveryAvailable)?.product.name}: this farm offers pickup only.`);
        const subtotal = lines.reduce((sum, line) => sum + Number(line.product.price) * line.quantity, 0);
        // Delivery fee is an explicit farmer rule, never inferred from distance.
        const fee = data.fulfilmentMethod === "farmer_delivery" ? Math.max(...lines.map((line) => Number(line.product.deliveryFee || 0))) : 0;
        const orderNumber = `ANI-${Date.now().toString().slice(-8)}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
        const [order] = await tx.insert(orders).values({
          orderNumber, buyerId: user.id, farmerId, status: "pending", fulfilmentMethod: data.fulfilmentMethod,
          subtotal: subtotal.toFixed(2), deliveryFee: fee.toFixed(2), total: (subtotal + fee).toFixed(2),
          paymentMethod: data.paymentMethod, paymentStatus: "pending", deliveryAddress: data.deliveryAddress, notes: data.notes,
        }).returning();
        for (const line of lines) {
          await tx.insert(orderItems).values({ orderId: order.id, productId: line.product.id, productName: line.product.name, quantity: line.quantity.toFixed(2), unitPrice: line.product.price, unit: line.product.unit, subtotal: (Number(line.product.price) * line.quantity).toFixed(2) });
          const remaining = Number(line.product.quantity) - line.quantity;
          await tx.update(inventory).set({ quantity: remaining.toFixed(2), updatedAt: new Date() }).where(eq(inventory.productId, line.product.id));
          if (remaining <= 5) await tx.insert(notifications).values({ userId: farmerId, type: "low_inventory", title: `Low stock: ${line.product.name}`, body: `${remaining.toFixed(2)} ${line.product.unit} remains after order ${orderNumber}.`, href: "/dashboard" });
        }
        await tx.insert(payments).values({ orderId: order.id, provider: "manual", method: data.paymentMethod, status: "pending", amount: (subtotal + fee).toFixed(2) });
        await tx.insert(deliveries).values({ orderId: order.id, method: data.fulfilmentMethod, fee: fee.toFixed(2), address: data.deliveryAddress, status: "not_started" });
        await tx.insert(notifications).values({ userId: farmerId, type: "new_order", title: `New order ${orderNumber}`, body: `${user.name} submitted ${lines.length} product line${lines.length > 1 ? "s" : ""}. Accept or reject it from your dashboard.`, href: "/dashboard" });
        output.push({ id: order.id, orderNumber });
      }
      return output;
    });
    await audit(user.id, "orders_submitted", "order", created.map((o) => o.id).join(","), { count: created.length, paymentMethod: data.paymentMethod });
    return Response.json({ orders: created, message: "Order submitted. Stock is reserved while the farmer reviews it. No online payment was collected." }, { status: 201 });
  } catch (error) {
    const response = authError(error);
    if (response) return response;
    const message = error instanceof Error ? error.message : "Checkout failed.";
    if (error instanceof Error && error.name === "ZodError") return Response.json({ error: "Check quantities and checkout details." }, { status: 400 });
    return Response.json({ error: message }, { status: 400 });
  }
}
