import { NextRequest } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { farmerProfiles, orders, reviews } from "@/db/schema";
import { authError, requireUser } from "@/lib/auth";
import { reviewSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { sameOrigin } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const user = await requireUser(["buyer", "business"]);
    const data = reviewSchema.parse(await req.json());
    const [order] = await db.select().from(orders).where(eq(orders.id, data.orderId)).limit(1);
    if (!order || order.buyerId !== user.id) return Response.json({ error: "Completed purchase not found." }, { status: 404 });
    if (order.status !== "completed") return Response.json({ error: "Reviews unlock only after you confirm receipt." }, { status: 409 });
    const existing = await db.select({ id: reviews.id }).from(reviews).where(eq(reviews.orderId, order.id)).limit(1);
    if (existing.length) return Response.json({ error: "This purchase has already been reviewed." }, { status: 409 });
    const [review] = await db.transaction(async (tx) => {
      const [created] = await tx.insert(reviews).values({ ...data, buyerId: user.id, farmerId: order.farmerId }).returning();
      await tx.execute(sql`update farmer_profiles set rating = (select avg(rating)::numeric(3,2) from reviews where farmer_id = ${order.farmerId}), rating_count = (select count(*)::int from reviews where farmer_id = ${order.farmerId}), updated_at = now() where user_id = ${order.farmerId}`);
      return [created];
    });
    await audit(user.id, "review_created", "review", review.id, { orderId: order.id });
    return Response.json({ review }, { status: 201 });
  } catch (error) {
    return authError(error) || Response.json({ error: "Review could not be submitted. Check all ratings and feedback." }, { status: 400 });
  }
}
