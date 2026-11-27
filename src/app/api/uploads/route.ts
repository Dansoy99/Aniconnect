import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { businessProfiles, farmerProfiles, verificationDocuments } from "@/db/schema";
import { authError, requireUser } from "@/lib/auth";
import { putPrivateDocument } from "@/lib/storage";
import { audit } from "@/lib/audit";
import { rateLimit, requestIp, sameOrigin } from "@/lib/security";

function validMagic(bytes: Buffer, mime: string) { if (mime === "application/pdf") return bytes.subarray(0, 4).toString() === "%PDF"; if (mime === "image/png") return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])); if (mime === "image/jpeg") return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255; return false; }
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return Response.json({ error: "Invalid origin" }, { status: 403 });
  if (!rateLimit(`upload:${requestIp(req)}`, 8, 300000)) return Response.json({ error: "Too many uploads. Try again later." }, { status: 429 });
  try {
    const user = await requireUser(["farmer", "business"]); const form = await req.formData(); const file = form.get("file");
    if (!(file instanceof File)) return Response.json({ error: "Choose a document." }, { status: 400 });
    if (!["image/jpeg", "image/png", "application/pdf"].includes(file.type) || file.size > 5 * 1024 * 1024 || file.size < 20) return Response.json({ error: "Use a JPEG, PNG or PDF no larger than 5 MB." }, { status: 400 });
    const bytes = Buffer.from(await file.arrayBuffer()); if (!validMagic(bytes, file.type)) return Response.json({ error: "The file contents do not match its declared format." }, { status: 400 });
    const extension = file.type === "image/png" ? "png" : file.type === "image/jpeg" ? "jpg" : "pdf"; const key = `${user.id}/${crypto.randomUUID()}.${extension}`;
    const storage = await putPrivateDocument(key, bytes, file.type);
    const [document] = await db.insert(verificationDocuments).values({ userId: user.id, kind: String(form.get("kind") || "verification").slice(0, 80), storageKey: key, originalName: file.name.slice(0, 200), mimeType: file.type, sizeBytes: file.size }).returning({ id: verificationDocuments.id });
    if (user.role === "farmer") await db.update(farmerProfiles).set({ verificationStatus: "pending", updatedAt: new Date() }).where(eq(farmerProfiles.userId, user.id)); else await db.update(businessProfiles).set({ verificationStatus: "pending", updatedAt: new Date() }).where(eq(businessProfiles.userId, user.id));
    await audit(user.id, "verification_document_uploaded", "document", document.id, { mimeType: file.type, sizeBytes: file.size, storage });
    return Response.json({ document, storage, message: storage === "s3" ? "Document uploaded privately for administrator review." : "Document stored privately in development storage. Configure S3 for a durable production deployment." }, { status: 201 });
  } catch (error) { return authError(error) || Response.json({ error: "Document upload failed. No public URL was created." }, { status: 500 }); }
}
