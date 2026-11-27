import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { farmerProfiles, inventory, notifications, products } from "@/db/schema";
import { authError, requireUser } from "@/lib/auth";
import { productSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { sameOrigin } from "@/lib/security";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const user = await requireUser(["farmer"]);
    const { id } = await params;
    const data = productSchema.partial().extend({ status: z.enum(["active", "paused"]).optional() }).parse(await req.json());
    const [existing] = await db.select().from(products).where(and(eq(products.id, id), eq(products.farmerId, user.id))).limit(1);
    if (!existing) return Response.json({ error: "Listing not found." }, { status: 404 });
    if (data.status === "active") {
      const [profile] = await db.select().from(farmerProfiles).where(eq(farmerProfiles.userId, user.id)).limit(1);
      if (profile?.verificationStatus !== "verified") return Response.json({ error: "Admin verification is required before publishing this listing." }, { status: 403 });
    }
    const body = await Promise.resolve(data);
    const updated = await db.transaction(async (tx) => {
      const [product] = await tx.update(products).set({
        ...(body.name ? { name: body.name } : {}), ...(body.description ? { description: body.description } : {}),
        ...(body.price ? { price: body.price.toFixed(2) } : {}), ...(body.unit ? { unit: body.unit } : {}),
        ...(body.harvestDate ? { harvestDate: body.harvestDate } : {}), ...(body.status ? { status: body.status } : {}), updatedAt: new Date(),
      }).where(eq(products.id, id)).returning();
      if (body.quantity !== undefined) {
        const [stock] = await tx.update(inventory).set({ quantity: body.quantity.toFixed(2), updatedAt: new Date() }).where(eq(inventory.productId, id)).returning();
        if (Number(stock.quantity) <= Number(stock.lowStockThreshold)) {
          await tx.insert(notifications).values({ userId: user.id, type: "low_inventory", title: `Low stock: ${product.name}`, body: `${stock.quantity} ${product.unit} remaining. Update inventory if this is no longer accurate.`, href: "/dashboard" });
        }
      }
      return product;
    });
    await audit(user.id, "product_updated", "product", id, { fields: Object.keys(data) });
    return Response.json({ product: updated });
  } catch (error) {
    const response = authError(error);
    if (response) return response;
    return Response.json({ error: "The listing could not be updated." }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const user = await requireUser(["farmer"]);
    const { id } = await params;
    const result = await db.update(products).set({ status: "archived", deletedAt: new Date(), updatedAt: new Date() }).where(and(eq(products.id, id), eq(products.farmerId, user.id))).returning({ id: products.id });
    if (!result.length) return Response.json({ error: "Listing not found." }, { status: 404 });
    await audit(user.id, "product_archived", "product", id);
    return Response.json({ ok: true });
  } catch (error) {
    return authError(error) || Response.json({ error: "Unable to archive this listing." }, { status: 500 });
  }
}
