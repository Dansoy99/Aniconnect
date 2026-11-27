import { relations } from "drizzle-orm";
import {
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  boolean,
} from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("buyer"),
  status: text("status").notNull().default("active"),
  phone: text("phone"),
  locale: text("locale").notNull().default("en"),
  isDemo: boolean("is_demo").notNull().default(false),
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  ...timestamps,
}, (t) => [uniqueIndex("users_email_unique").on(t.email), index("users_role_status_idx").on(t.role, t.status)]);

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("sessions_token_unique").on(t.tokenHash), index("sessions_user_idx").on(t.userId)]);

export const verificationTokens = pgTable("verification_tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull(),
  type: text("type").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("verification_token_lookup_idx").on(t.tokenHash, t.type)]);

export const farmerProfiles = pgTable("farmer_profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  farmName: text("farm_name").notNull(),
  bio: text("bio").notNull().default(""),
  verificationStatus: text("verification_status").notNull().default("unverified"),
  rejectionReason: text("rejection_reason"),
  rating: numeric("rating", { precision: 3, scale: 2 }).notNull().default("0"),
  ratingCount: integer("rating_count").notNull().default(0),
  isDemo: boolean("is_demo").notNull().default(false),
  ...timestamps,
}, (t) => [uniqueIndex("farmer_user_unique").on(t.userId), index("farmer_verification_idx").on(t.verificationStatus)]);

export const buyerProfiles = pgTable("buyer_profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  defaultAddress: text("default_address"),
  deliveryNotes: text("delivery_notes"),
  ...timestamps,
}, (t) => [uniqueIndex("buyer_user_unique").on(t.userId)]);

export const businessProfiles = pgTable("business_profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  businessName: text("business_name").notNull(),
  businessType: text("business_type").notNull(),
  permitNumber: text("permit_number"),
  verificationStatus: text("verification_status").notNull().default("pending"),
  address: text("address").notNull(),
  isDemo: boolean("is_demo").notNull().default(false),
  ...timestamps,
}, (t) => [uniqueIndex("business_user_unique").on(t.userId), index("business_verification_idx").on(t.verificationStatus)]);

export const addresses = pgTable("addresses", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  recipient: text("recipient").notNull(),
  phone: text("phone").notNull(),
  province: text("province").notNull(),
  municipality: text("municipality").notNull(),
  barangay: text("barangay"),
  street: text("street").notNull(),
  latitude: numeric("latitude", { precision: 10, scale: 7 }),
  longitude: numeric("longitude", { precision: 10, scale: 7 }),
  isDefault: boolean("is_default").notNull().default(false),
  ...timestamps,
}, (t) => [index("addresses_user_idx").on(t.userId), index("addresses_geo_idx").on(t.province, t.municipality)]);

export const farms = pgTable("farms", {
  id: uuid("id").primaryKey().defaultRandom(),
  farmerId: uuid("farmer_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  province: text("province").notNull(),
  municipality: text("municipality").notNull(),
  barangay: text("barangay").notNull(),
  latitude: numeric("latitude", { precision: 10, scale: 7 }),
  longitude: numeric("longitude", { precision: 10, scale: 7 }),
  sizeHectares: numeric("size_hectares", { precision: 8, scale: 2 }),
  deliveryAvailable: boolean("delivery_available").notNull().default(false),
  deliveryFee: numeric("delivery_fee", { precision: 12, scale: 2 }),
  deliveryNotes: text("delivery_notes"),
  isDemo: boolean("is_demo").notNull().default(false),
  ...timestamps,
}, (t) => [index("farms_farmer_idx").on(t.farmerId), index("farms_location_idx").on(t.province, t.municipality)]);

export const categories = pgTable("product_categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
}, (t) => [uniqueIndex("category_slug_unique").on(t.slug)]);

export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  farmerId: uuid("farmer_id").notNull().references(() => users.id),
  farmId: uuid("farm_id").notNull().references(() => farms.id),
  categoryId: uuid("category_id").notNull().references(() => categories.id),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  description: text("description").notNull(),
  price: numeric("price", { precision: 12, scale: 2 }).notNull(),
  unit: text("unit").notNull(),
  harvestDate: date("harvest_date").notNull(),
  status: text("status").notNull().default("active"),
  isFeatured: boolean("is_featured").notNull().default(false),
  isDemo: boolean("is_demo").notNull().default(false),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  ...timestamps,
}, (t) => [uniqueIndex("product_slug_unique").on(t.slug), index("products_discovery_idx").on(t.status, t.categoryId, t.price), index("products_farmer_idx").on(t.farmerId, t.status), index("products_harvest_idx").on(t.harvestDate)]);

export const productImages = pgTable("product_images", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  alt: text("alt").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("product_images_product_idx").on(t.productId, t.sortOrder)]);

export const inventory = pgTable("inventory", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  quantity: numeric("quantity", { precision: 12, scale: 2 }).notNull().default("0"),
  lowStockThreshold: numeric("low_stock_threshold", { precision: 12, scale: 2 }).notNull().default("5"),
  ...timestamps,
}, (t) => [uniqueIndex("inventory_product_unique").on(t.productId), index("inventory_quantity_idx").on(t.quantity)]);

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderNumber: text("order_number").notNull(),
  buyerId: uuid("buyer_id").notNull().references(() => users.id),
  farmerId: uuid("farmer_id").notNull().references(() => users.id),
  status: text("status").notNull().default("pending"),
  fulfilmentMethod: text("fulfilment_method").notNull(),
  subtotal: numeric("subtotal", { precision: 12, scale: 2 }).notNull(),
  deliveryFee: numeric("delivery_fee", { precision: 12, scale: 2 }).notNull().default("0"),
  total: numeric("total", { precision: 12, scale: 2 }).notNull(),
  paymentMethod: text("payment_method").notNull(),
  paymentStatus: text("payment_status").notNull().default("unpaid"),
  deliveryAddress: text("delivery_address"),
  notes: text("notes"),
  cancellationReason: text("cancellation_reason"),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  ...timestamps,
}, (t) => [uniqueIndex("order_number_unique").on(t.orderNumber), index("orders_buyer_idx").on(t.buyerId, t.createdAt), index("orders_farmer_status_idx").on(t.farmerId, t.status), index("orders_created_idx").on(t.createdAt)]);

export const orderItems = pgTable("order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: uuid("product_id").references(() => products.id),
  productName: text("product_name").notNull(),
  unit: text("unit").notNull(),
  quantity: numeric("quantity", { precision: 12, scale: 2 }).notNull(),
  unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).notNull(),
  subtotal: numeric("subtotal", { precision: 12, scale: 2 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("order_items_order_idx").on(t.orderId), index("order_items_product_idx").on(t.productId)]);

export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(),
  method: text("method").notNull(),
  status: text("status").notNull().default("pending"),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  reference: text("reference"),
  metadata: jsonb("metadata"),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  ...timestamps,
}, (t) => [uniqueIndex("payment_order_unique").on(t.orderId), index("payment_status_idx").on(t.status, t.provider)]);

export const deliveries = pgTable("deliveries", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  method: text("method").notNull(),
  status: text("status").notNull().default("not_started"),
  fee: numeric("fee", { precision: 12, scale: 2 }).notNull().default("0"),
  address: text("address"),
  riderName: text("rider_name"),
  riderPhone: text("rider_phone"),
  estimatedAt: timestamp("estimated_at", { withTimezone: true }),
  deliveredAt: timestamp("delivered_at", { withTimezone: true }),
  ...timestamps,
}, (t) => [uniqueIndex("delivery_order_unique").on(t.orderId), index("delivery_status_idx").on(t.status)]);

export const quotations = pgTable("quotations", {
  id: uuid("id").primaryKey().defaultRandom(),
  businessId: uuid("business_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  notes: text("notes"),
  status: text("status").notNull().default("open"),
  targetDeliveryDate: date("target_delivery_date").notNull(),
  deliveryLocation: text("delivery_location").notNull(),
  recurrence: text("recurrence").notNull().default("one_off"),
  acceptedOfferId: uuid("accepted_offer_id"),
  ...timestamps,
}, (t) => [index("quotations_business_idx").on(t.businessId, t.status), index("quotations_open_idx").on(t.status, t.targetDeliveryDate)]);

export const quotationItems = pgTable("quotation_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  quotationId: uuid("quotation_id").notNull().references(() => quotations.id, { onDelete: "cascade" }),
  categoryId: uuid("category_id").references(() => categories.id),
  productName: text("product_name").notNull(),
  quantity: numeric("quantity", { precision: 12, scale: 2 }).notNull(),
  unit: text("unit").notNull(),
  targetPrice: numeric("target_price", { precision: 12, scale: 2 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("quotation_items_quote_idx").on(t.quotationId)]);

export const quotationOffers = pgTable("quotation_offers", {
  id: uuid("id").primaryKey().defaultRandom(),
  quotationId: uuid("quotation_id").notNull().references(() => quotations.id, { onDelete: "cascade" }),
  farmerId: uuid("farmer_id").notNull().references(() => users.id),
  totalPrice: numeric("total_price", { precision: 12, scale: 2 }).notNull(),
  message: text("message").notNull(),
  status: text("status").notNull().default("submitted"),
  validUntil: date("valid_until").notNull(),
  ...timestamps,
}, (t) => [uniqueIndex("quote_farmer_unique").on(t.quotationId, t.farmerId), index("quote_offers_quote_idx").on(t.quotationId, t.status)]);

export const conversations = pgTable("conversations", {
  id: uuid("id").primaryKey().defaultRandom(),
  buyerId: uuid("buyer_id").notNull().references(() => users.id),
  farmerId: uuid("farmer_id").notNull().references(() => users.id),
  orderId: uuid("order_id").references(() => orders.id),
  productId: uuid("product_id").references(() => products.id),
  quotationId: uuid("quotation_id").references(() => quotations.id),
  lastMessageAt: timestamp("last_message_at", { withTimezone: true }).notNull().defaultNow(),
  ...timestamps,
}, (t) => [index("conversations_buyer_idx").on(t.buyerId, t.lastMessageAt), index("conversations_farmer_idx").on(t.farmerId, t.lastMessageAt)]);

export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  conversationId: uuid("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  senderId: uuid("sender_id").notNull().references(() => users.id),
  body: text("body").notNull(),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("messages_conversation_idx").on(t.conversationId, t.createdAt)]);

export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  href: text("href"),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("notifications_user_idx").on(t.userId, t.readAt, t.createdAt)]);

export const reviews = pgTable("reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  buyerId: uuid("buyer_id").notNull().references(() => users.id),
  farmerId: uuid("farmer_id").notNull().references(() => users.id),
  rating: integer("rating").notNull(),
  productQuality: integer("product_quality").notNull(),
  communication: integer("communication").notNull(),
  fulfilment: integer("fulfilment").notNull(),
  feedback: text("feedback").notNull(),
  ...timestamps,
}, (t) => [uniqueIndex("review_order_unique").on(t.orderId), index("reviews_farmer_idx").on(t.farmerId, t.createdAt)]);

export const marketPrices = pgTable("market_prices", {
  id: uuid("id").primaryKey().defaultRandom(),
  categoryId: uuid("category_id").references(() => categories.id),
  productName: text("product_name").notNull(),
  province: text("province").notNull(),
  municipality: text("municipality").notNull(),
  price: numeric("price", { precision: 12, scale: 2 }).notNull(),
  unit: text("unit").notNull(),
  sourceType: text("source_type").notNull(),
  sourceName: text("source_name").notNull(),
  sourceUrl: text("source_url"),
  notes: text("notes"),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull(),
  verifiedBy: uuid("verified_by").references(() => users.id),
  ...timestamps,
}, (t) => [index("market_prices_product_date_idx").on(t.productName, t.recordedAt), index("market_prices_source_idx").on(t.sourceType, t.province)]);

export const harvestForecasts = pgTable("harvest_forecasts", {
  id: uuid("id").primaryKey().defaultRandom(),
  farmerId: uuid("farmer_id").notNull().references(() => users.id),
  farmId: uuid("farm_id").notNull().references(() => farms.id),
  categoryId: uuid("category_id").references(() => categories.id),
  productName: text("product_name").notNull(),
  quantity: numeric("quantity", { precision: 12, scale: 2 }).notNull(),
  unit: text("unit").notNull(),
  expectedHarvestDate: date("expected_harvest_date").notNull(),
  expectedPrice: numeric("expected_price", { precision: 12, scale: 2 }).notNull(),
  status: text("status").notNull().default("planned"),
  isDemo: boolean("is_demo").notNull().default(false),
  ...timestamps,
}, (t) => [index("harvest_date_idx").on(t.expectedHarvestDate, t.status), index("harvest_farmer_idx").on(t.farmerId)]);

export const harvestInterests = pgTable("harvest_interests", {
  id: uuid("id").primaryKey().defaultRandom(),
  forecastId: uuid("forecast_id").notNull().references(() => harvestForecasts.id, { onDelete: "cascade" }),
  buyerId: uuid("buyer_id").notNull().references(() => users.id),
  quantity: numeric("quantity", { precision: 12, scale: 2 }).notNull(),
  message: text("message"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("harvest_interest_unique").on(t.forecastId, t.buyerId), index("harvest_interest_forecast_idx").on(t.forecastId)]);

export const verificationDocuments = pgTable("verification_documents", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  storageKey: text("storage_key").notNull(),
  originalName: text("original_name").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  status: text("status").notNull().default("pending"),
  reviewedBy: uuid("reviewed_by").references(() => users.id),
  notes: text("notes"),
  ...timestamps,
}, (t) => [index("verification_docs_user_idx").on(t.userId, t.status)]);

export const reports = pgTable("reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  reporterId: uuid("reporter_id").notNull().references(() => users.id),
  productId: uuid("product_id").references(() => products.id),
  reason: text("reason").notNull(),
  details: text("details").notNull(),
  status: text("status").notNull().default("open"),
  resolution: text("resolution"),
  ...timestamps,
}, (t) => [index("reports_status_idx").on(t.status, t.createdAt)]);

export const disputes = pgTable("disputes", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id),
  openedBy: uuid("opened_by").notNull().references(() => users.id),
  reason: text("reason").notNull(),
  status: text("status").notNull().default("open"),
  resolution: text("resolution"),
  ...timestamps,
}, (t) => [index("disputes_order_idx").on(t.orderId), index("disputes_status_idx").on(t.status, t.createdAt)]);

export const educationalResources = pgTable("educational_resources", {
  id: uuid("id").primaryKey().defaultRandom(),
  authorId: uuid("author_id").references(() => users.id),
  slug: text("slug").notNull(),
  title: text("title").notNull(),
  excerpt: text("excerpt").notNull(),
  content: text("content").notNull(),
  category: text("category").notNull(),
  language: text("language").notNull().default("en"),
  readMinutes: integer("read_minutes").notNull().default(5),
  isPublished: boolean("is_published").notNull().default(true),
  isDemo: boolean("is_demo").notNull().default(false),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  ...timestamps,
}, (t) => [uniqueIndex("resource_slug_unique").on(t.slug), index("resources_published_idx").on(t.isPublished, t.category)]);

export const announcements = pgTable("announcements", {
  id: uuid("id").primaryKey().defaultRandom(),
  authorId: uuid("author_id").references(() => users.id),
  title: text("title").notNull(),
  body: text("body").notNull(),
  audience: text("audience").notNull().default("all"),
  isActive: boolean("is_active").notNull().default(true),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull().defaultNow(),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  ...timestamps,
}, (t) => [index("announcements_active_idx").on(t.isActive, t.audience)]);

export const searchEvents = pgTable("search_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  query: text("query").notNull(),
  category: text("category"),
  location: text("location"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("search_events_created_idx").on(t.createdAt), index("search_events_query_idx").on(t.query)]);

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  actorId: uuid("actor_id").references(() => users.id),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id"),
  metadata: jsonb("metadata"),
  ipAddress: text("ip_address"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("audit_actor_idx").on(t.actorId, t.createdAt), index("audit_entity_idx").on(t.entityType, t.entityId)]);

export const usersRelations = relations(users, ({ one, many }) => ({
  farmerProfile: one(farmerProfiles, { fields: [users.id], references: [farmerProfiles.userId] }),
  farms: many(farms),
  products: many(products),
}));
export const productsRelations = relations(products, ({ one, many }) => ({
  farmer: one(users, { fields: [products.farmerId], references: [users.id] }),
  farm: one(farms, { fields: [products.farmId], references: [farms.id] }),
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  images: many(productImages),
  inventory: one(inventory, { fields: [products.id], references: [inventory.productId] }),
}));
export const ordersRelations = relations(orders, ({ many }) => ({ items: many(orderItems) }));
export const orderItemsRelations = relations(orderItems, ({ one }) => ({ order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }) }));

export type User = typeof users.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Role = "farmer" | "buyer" | "business" | "admin";
