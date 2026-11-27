import { db } from "@/db";
import { auditLogs } from "@/db/schema";

export async function audit(actorId: string | null, action: string, entityType: string, entityId?: string, metadata?: Record<string, unknown>, ipAddress?: string) {
  await db.insert(auditLogs).values({ actorId, action, entityType, entityId, metadata, ipAddress });
}
