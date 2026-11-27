import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { farms, farmerProfiles, inventory, productImages, products, searchEvents } from "@/db/schema";
import { authError, getCurrentUser, requireUser } from "@/lib/auth";
import { listProducts } from "@/lib/market";
import { productSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import { audit } from "@/lib/audit";
import { sameOrigin } from "@/lib/security";

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const result = await listProducts({
    q: p.get("q") || undefined,
    category: p.get("category") || undefined,
    municipality: p.get("municipality") || undefined,
    minPrice: p.has("minPrice") ? Number(p.get("minPrice")) : undefined,
    maxPrice: p.has("maxPrice") ? Number(p.get("maxPrice")) : undefined,
    page: Number(p.get("page") || 1),
    limit: Number(p.get("limit") || 12),
    sort: p.get("sort") || undefined,
  });
  if (p.get("q")) {
    const user = await getCurrentUser();
    await db.insert(searchEvents).values({ userId: user?.id, query: p.get("q")!.slice(0, 100), category: p.get("category"), location: p.get("municipality") });
  }
  return Response.json(result);
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const user = await requireUser(["farmer"]);
    const data = productSchema.parse(await req.json());
    const [profile] = await db.select().from(farmerProfiles).where(eq(farmerProfiles.userId, user.id)).limit(1);
    const [farm] = await db.select().from(farms).where(and(eq(farms.id, data.farmId), eq(farms.farmerId, user.id))).limit(1);
    if (!profile || !farm) return Response.json({ error: "Choose a farm that belongs to your account." }, { status: 400 });
    const verified = profile.verificationStatus === "verified";
    const result = await db.transaction(async (tx) => {
      const slug = `${slugify(data.name)}-${crypto.randomUUID().slice(0, 8)}`;
      const [product] = await tx.insert(products).values({
        farmerId: user.id, farmId: farm.id, categoryId: data.categoryId, name: data.name, slug,
        description: data.description, price: data.price.toFixed(2), unit: data.unit, harvestDate: data.harvestDate,
        status: verified ? "active" : "paused", isDemo: user.isDemo,
      }).returning();
      await tx.insert(inventory).values({ productId: product.id, quantity: data.quantity.toFixed(2) });
      if (data.imageUrl) await tx.insert(productImages).values({ productId: product.id, url: data.imageUrl, alt: `${data.name} from ${farm.name}` });
      return product;
    });
    await audit(user.id, "product_created", "product", result.id, { status: result.status });
    return Response.json({ product: result, message: verified ? "Your harvest is now listed." : "Saved as paused. An administrator must verify your farm before it can be published." }, { status: 201 });
  } catch (error) {
    const response = authError(error);
    if (response) return response;
    if (error instanceof Error && error.name === "ZodError") return Response.json({ error: "Check product details, price, quantity and harvest date." }, { status: 400 });
    console.error("create product", error);
    return Response.json({ error: "The listing could not be saved." }, { status: 500 });
  }
}
