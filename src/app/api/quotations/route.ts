import { NextRequest } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { businessProfiles, notifications, quotationItems, quotations, users } from "@/db/schema";
import { authError, requireUser } from "@/lib/auth";
import { quotationSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { sameOrigin } from "@/lib/security";

export async function GET() {
  try {
    const user = await requireUser(["business", "farmer"]);
    const rows = await db.select().from(quotations).where(user.role === "business" ? eq(quotations.businessId, user.id) : eq(quotations.status, "open")).orderBy(desc(quotations.createdAt)).limit(50);
    return Response.json({ quotations: rows });
  } catch (error) { return authError(error) || Response.json({ error: "Unable to load quotations." }, { status: 500 }); }
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const user = await requireUser(["business"]);
    const [profile] = await db.select().from(businessProfiles).where(eq(businessProfiles.userId, user.id)).limit(1);
    if (!profile || profile.verificationStatus !== "verified") return Response.json({ error: "Business verification is required before requesting quotations." }, { status: 403 });
    const data = quotationSchema.parse(await req.json());
    const quote = await db.transaction(async (tx) => {
      const [created] = await tx.insert(quotations).values({ businessId: user.id, title: data.title, notes: data.notes, targetDeliveryDate: data.targetDeliveryDate, deliveryLocation: data.deliveryLocation, recurrence: data.recurrence }).returning();
      await tx.insert(quotationItems).values(data.items.map((item) => ({ quotationId: created.id, productName: item.productName, quantity: item.quantity.toFixed(2), unit: item.unit, targetPrice: item.targetPrice?.toFixed(2) })));
      return created;
    });
    await audit(user.id, "quotation_created", "quotation", quote.id, { items: data.items.length });
    return Response.json({ quotation: quote }, { status: 201 });
  } catch (error) { return authError(error) || Response.json({ error: "Check the quotation products, quantities and date." }, { status: 400 }); }
}
