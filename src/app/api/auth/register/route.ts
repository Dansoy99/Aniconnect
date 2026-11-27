import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { businessProfiles, buyerProfiles, farmerProfiles, farms, users, verificationTokens } from "@/db/schema";
import { registerSchema } from "@/lib/validation";
import { createSession } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { hashToken, newToken, rateLimit, requestIp, sameOrigin } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  if (!rateLimit(`register:${requestIp(req)}`, 5, 300000)) return Response.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
  try {
    const data = registerSchema.parse(await req.json());
    if (data.role === "farmer" && (!data.farmName || !data.province || !data.municipality || !data.barangay)) {
      return Response.json({ error: "Farm name, province, municipality and barangay are required for farmers." }, { status: 400 });
    }
    if (data.role === "business" && (!data.businessName || !data.businessType || !data.address)) {
      return Response.json({ error: "Business name, type and address are required." }, { status: 400 });
    }
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, data.email)).limit(1);
    if (existing.length) return Response.json({ error: "An account already uses this email." }, { status: 409 });
    const passwordHash = await bcrypt.hash(data.password, 12);
    const result = await db.transaction(async (tx) => {
      const [user] = await tx.insert(users).values({ name: data.name, email: data.email, passwordHash, role: data.role, phone: data.phone }).returning();
      if (data.role === "farmer") {
        await tx.insert(farmerProfiles).values({ userId: user.id, farmName: data.farmName!, verificationStatus: "unverified" });
        await tx.insert(farms).values({ farmerId: user.id, name: data.farmName!, province: data.province!, municipality: data.municipality!, barangay: data.barangay!, description: "Farm profile awaiting farmer details and verification." });
      } else if (data.role === "business") {
        await tx.insert(businessProfiles).values({ userId: user.id, businessName: data.businessName!, businessType: data.businessType!, address: data.address!, verificationStatus: "pending" });
      } else {
        await tx.insert(buyerProfiles).values({ userId: user.id });
      }
      const token = newToken();
      await tx.insert(verificationTokens).values({ userId: user.id, tokenHash: hashToken(token), type: "email", expiresAt: new Date(Date.now() + 86400000) });
      return { user, token };
    });
    await createSession(result.user.id);
    await audit(result.user.id, "account_registered", "user", result.user.id, { role: data.role });
    const verificationUrl = `${req.nextUrl.origin}/api/auth/verify?token=${result.token}`;
    // A real deployment must send this URL through an email provider. The link is
    // exposed only in local development so the complete workflow remains testable.
    return Response.json({ user: { id: result.user.id, name: result.user.name, role: result.user.role }, verificationRequired: true, ...(process.env.NODE_ENV !== "production" ? { developmentVerificationUrl: verificationUrl } : {}) }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.name === "ZodError") return Response.json({ error: "Please check the highlighted registration details." }, { status: 400 });
    console.error("register", error);
    return Response.json({ error: "Registration could not be completed." }, { status: 500 });
  }
}
