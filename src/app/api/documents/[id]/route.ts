import { eq } from "drizzle-orm";
import { db } from "@/db";
import { verificationDocuments } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getPrivateDocument } from "@/lib/storage";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) { const user = await getCurrentUser(); if (!user) return new Response("Unauthorized", { status: 401 }); const { id } = await params; const [document] = await db.select().from(verificationDocuments).where(eq(verificationDocuments.id, id)).limit(1); if (!document || document.userId !== user.id && user.role !== "admin") return new Response("Not found", { status: 404 }); try { const bytes = await getPrivateDocument(document.storageKey); return new Response(new Uint8Array(bytes), { headers: { "Content-Type": document.mimeType, "Content-Disposition": `attachment; filename="verification-${document.id}.${document.mimeType === "application/pdf" ? "pdf" : document.mimeType === "image/png" ? "png" : "jpg"}"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } }); } catch { return new Response("Document storage unavailable", { status: 503 }); } }
