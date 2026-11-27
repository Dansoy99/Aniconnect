import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { businessProfiles, farmerProfiles, notifications, users, verificationDocuments } from "@/db/schema";
import { authError, requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { sameOrigin } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const admin = await requireUser(["admin"]);
    const data = z.object({ userId: z.string().uuid(), action: z.enum(["approve", "reject"]), notes: z.string().trim().max(1000).optional() }).parse(await req.json());
    if (data.action === "reject" && !data.notes) return Response.json({ error: "A rejection reason is required." }, { status: 400 });
    const [target] = await db.select().from(users).where(eq(users.id, data.userId)).limit(1);
    if (!target || !["farmer", "business"].includes(target.role)) return Response.json({ error: "Verification subject not found." }, { status: 404 });
    const status = data.action === "approve" ? "verified" : "rejected";
    if (target.role === "farmer") await db.update(farmerProfiles).set({ verificationStatus: status, rejectionReason: data.notes, updatedAt: new Date() }).where(eq(farmerProfiles.userId, target.id));
    else await db.update(businessProfiles).set({ verificationStatus: status, updatedAt: new Date() }).where(eq(businessProfiles.userId, target.id));
    await db.update(verificationDocuments).set({ status, reviewedBy: admin.id, notes: data.notes, updatedAt: new Date() }).where(eq(verificationDocuments.userId, target.id));
    await db.insert(notifications).values({ userId: target.id, type: "verification", title: `Verification ${status}`, body: data.notes || (status === "verified" ? "Your profile has been reviewed by an administrator." : "Please review the reason and submit updated information."), href: "/dashboard" });
    await audit(admin.id, `verification_${status}`, "user", target.id, { role: target.role, notes: data.notes });
    return Response.json({ ok: true, status });
  } catch (error) { return authError(error) || Response.json({ error: "Verification could not be updated." }, { status: 400 }); }
}
