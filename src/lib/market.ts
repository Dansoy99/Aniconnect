import "server-only";
import { and, asc, desc, eq, gt, gte, ilike, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { categories, farms, farmerProfiles, inventory, productImages, products, users } from "@/db/schema";

export type MarketplaceProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: string;
  unit: string;
  harvestDate: string;
  status: string;
  isFeatured: boolean;
  isDemo: boolean;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  farmerId: string;
  farmId: string;
  farmerName: string;
  farmName: string;
  verificationStatus: string;
  rating: string;
  ratingCount: number;
  deliveryAvailable: boolean;
  deliveryFee: string | null;
  deliveryNotes: string | null;
  province: string;
  municipality: string;
  barangay: string;
  latitude: string | null;
  longitude: string | null;
  quantity: string;
  lowStockThreshold: string;
  imageUrl: string | null;
  imageAlt: string | null;
};

const selection = {
  id: products.id,
  name: products.name,
  slug: products.slug,
  description: products.description,
  price: products.price,
  unit: products.unit,
  harvestDate: products.harvestDate,
  status: products.status,
  isFeatured: products.isFeatured,
  isDemo: products.isDemo,
  categoryId: categories.id,
  categoryName: categories.name,
  categorySlug: categories.slug,
  farmerId: users.id,
  farmId: farms.id,
  farmerName: users.name,
  farmName: farmerProfiles.farmName,
  verificationStatus: farmerProfiles.verificationStatus,
  rating: farmerProfiles.rating,
  ratingCount: farmerProfiles.ratingCount,
  deliveryAvailable: farms.deliveryAvailable,
  deliveryFee: farms.deliveryFee,
  deliveryNotes: farms.deliveryNotes,
  province: farms.province,
  municipality: farms.municipality,
  barangay: farms.barangay,
  latitude: farms.latitude,
  longitude: farms.longitude,
  quantity: inventory.quantity,
  lowStockThreshold: inventory.lowStockThreshold,
  imageUrl: productImages.url,
  imageAlt: productImages.alt,
};

function baseQuery() {
  return db.select(selection).from(products)
    .innerJoin(users, eq(products.farmerId, users.id))
    .innerJoin(farmerProfiles, eq(farmerProfiles.userId, users.id))
    .innerJoin(farms, eq(products.farmId, farms.id))
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .innerJoin(inventory, eq(inventory.productId, products.id))
    .leftJoin(productImages, and(eq(productImages.productId, products.id), eq(productImages.sortOrder, 0)));
}

export type ProductFilters = {
  q?: string;
  category?: string;
  municipality?: string;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
  sort?: string;
  farmerId?: string;
  includeInactive?: boolean;
};

export async function listProducts(filters: ProductFilters = {}) {
  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(48, Math.max(1, filters.limit || 12));
  const conditions: SQL[] = [isNull(products.deletedAt), eq(users.status, "active")];
  if (!filters.includeInactive) {
    conditions.push(eq(products.status, "active"), gt(inventory.quantity, "0"));
  }
  if (filters.farmerId) conditions.push(eq(products.farmerId, filters.farmerId));
  if (filters.q) {
    const term = `%${filters.q.slice(0, 100)}%`;
    conditions.push(or(ilike(products.name, term), ilike(products.description, term), ilike(farmerProfiles.farmName, term))!);
  }
  if (filters.category) conditions.push(eq(categories.slug, filters.category));
  if (filters.municipality) conditions.push(eq(farms.municipality, filters.municipality));
  if (filters.minPrice !== undefined && Number.isFinite(filters.minPrice)) conditions.push(gte(products.price, String(filters.minPrice)));
  if (filters.maxPrice !== undefined && Number.isFinite(filters.maxPrice)) conditions.push(lte(products.price, String(filters.maxPrice)));
  const order = filters.sort === "price_asc" ? asc(products.price)
    : filters.sort === "price_desc" ? desc(products.price)
      : filters.sort === "harvest" ? asc(products.harvestDate)
        : filters.sort === "rating" ? desc(farmerProfiles.rating)
          : [desc(products.isFeatured), desc(products.createdAt)];
  const rows = await baseQuery().where(and(...conditions)).orderBy(...(Array.isArray(order) ? order : [order])).limit(limit).offset((page - 1) * limit);
  const countResult = await db.select({ count: sql<number>`count(*)::int` }).from(products)
    .innerJoin(users, eq(products.farmerId, users.id))
    .innerJoin(farmerProfiles, eq(farmerProfiles.userId, users.id))
    .innerJoin(farms, eq(products.farmId, farms.id))
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .innerJoin(inventory, eq(inventory.productId, products.id))
    .where(and(...conditions));
  return { products: rows as MarketplaceProduct[], total: countResult[0]?.count || 0, page, pages: Math.max(1, Math.ceil((countResult[0]?.count || 0) / limit)) };
}

export async function getProduct(idOrSlug: string) {
  const isUuid = /^[0-9a-f-]{36}$/i.test(idOrSlug);
  const result = await baseQuery().where(and(isUuid ? eq(products.id, idOrSlug) : eq(products.slug, idOrSlug), isNull(products.deletedAt))).limit(1);
  return (result[0] as MarketplaceProduct | undefined) || null;
}

export async function getCategories() {
  return db.select().from(categories).orderBy(asc(categories.sortOrder));
}

export async function getMunicipalities() {
  const result = await db.selectDistinct({ municipality: farms.municipality, province: farms.province }).from(farms).orderBy(asc(farms.municipality));
  return result;
}
