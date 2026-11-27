import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160).transform((v) => v.toLowerCase()),
  password: z.string().min(10).max(128).regex(/[A-Z]/, "Add an uppercase letter").regex(/[0-9]/, "Add a number"),
  role: z.enum(["buyer", "farmer", "business"]),
  phone: z.string().trim().max(30).optional(),
  farmName: z.string().trim().max(120).optional(),
  businessName: z.string().trim().max(120).optional(),
  businessType: z.string().trim().max(80).optional(),
  address: z.string().trim().max(400).optional(),
  province: z.string().trim().max(100).optional(),
  municipality: z.string().trim().max(100).optional(),
  barangay: z.string().trim().max(100).optional(),
});

export const loginSchema = z.object({ email: z.string().email().transform((v) => v.toLowerCase()), password: z.string().min(1).max(128) });

export const productSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(20).max(2000),
  categoryId: z.string().uuid(),
  farmId: z.string().uuid(),
  price: z.coerce.number().positive().max(1_000_000),
  quantity: z.coerce.number().positive().max(1_000_000),
  unit: z.enum(["kg", "sack", "crate", "bundle", "piece", "ton", "liter"]),
  harvestDate: z.string().date(),
  imageUrl: z.string().url().max(1000).optional().or(z.literal("")),
});

export const checkoutSchema = z.object({
  items: z.array(z.object({ productId: z.string().uuid(), quantity: z.coerce.number().positive().max(100000) })).min(1).max(30),
  fulfilmentMethod: z.enum(["pickup", "farmer_delivery"]),
  paymentMethod: z.enum(["cash_on_pickup", "bank_transfer", "gcash", "maya"]),
  deliveryAddress: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const reviewSchema = z.object({
  orderId: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  productQuality: z.coerce.number().int().min(1).max(5),
  communication: z.coerce.number().int().min(1).max(5),
  fulfilment: z.coerce.number().int().min(1).max(5),
  feedback: z.string().trim().min(10).max(1500),
});

export const quotationSchema = z.object({
  title: z.string().trim().min(3).max(160),
  notes: z.string().trim().max(1500).optional(),
  targetDeliveryDate: z.string().date(),
  deliveryLocation: z.string().trim().min(3).max(300),
  recurrence: z.enum(["one_off", "weekly", "biweekly", "monthly"]).default("one_off"),
  items: z.array(z.object({
    productName: z.string().trim().min(2).max(120),
    quantity: z.coerce.number().positive().max(1000000),
    unit: z.string().trim().min(1).max(20),
    targetPrice: z.coerce.number().positive().optional(),
  })).min(1).max(20),
});
