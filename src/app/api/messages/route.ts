import { NextRequest } from "next/server";
import { and, desc, eq, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { conversations, messages, notifications, products, users } from "@/db/schema";
import { authError, requireUser } from "@/lib/auth";
import { cleanText, sameOrigin } from "@/lib/security";

const messageSchema = z.object({ conversationId: z.string().uuid().optional(), recipientId: z.string().uuid().optional(), productId: z.string().uuid().optional(), orderId: z.string().uuid().optional(), body: z.string().trim().min(1).max(3000) });

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser();
    const selected = req.nextUrl.searchParams.get("conversation");
    const list = await db.select({ conversation: conversations, otherName: users.name }).from(conversations)
      .innerJoin(users, sql`${users.id} = case when ${conversations.buyerId} = ${user.id} then ${conversations.farmerId} else ${conversations.buyerId} end`)
      .where(or(eq(conversations.buyerId, user.id), eq(conversations.farmerId, user.id))).orderBy(desc(conversations.lastMessageAt)).limit(50);
    // The join expression above cannot compare two columns portably; fetch names separately below.
    const conversationIds = list.map((item) => item.conversation.id);
    const selectedId = selected && conversationIds.includes(selected) ? selected : conversationIds[0];
    const thread = selectedId ? await db.select({ message: messages, senderName: users.name }).from(messages).innerJoin(users, eq(users.id, messages.senderId)).where(eq(messages.conversationId, selectedId)).orderBy(messages.createdAt) : [];
    return Response.json({ conversations: list, selectedId, messages: thread });
  } catch (error) {
    return authError(error) || Response.json({ error: "Messages could not be loaded." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const user = await requireUser();
    const data = messageSchema.parse(await req.json());
    let conversationId = data.conversationId;
    let recipientId = data.recipientId;
    if (conversationId) {
      const [existing] = await db.select().from(conversations).where(eq(conversations.id, conversationId)).limit(1);
      if (!existing || ![existing.buyerId, existing.farmerId].includes(user.id)) return Response.json({ error: "Conversation not found." }, { status: 404 });
      recipientId = existing.buyerId === user.id ? existing.farmerId : existing.buyerId;
    } else {
      if (!recipientId) return Response.json({ error: "Choose a recipient." }, { status: 400 });
      const [recipient] = await db.select().from(users).where(eq(users.id, recipientId)).limit(1);
      if (!recipient) return Response.json({ error: "Recipient not found." }, { status: 404 });
      const buyerId = user.role === "farmer" ? recipientId : user.id;
      const farmerId = user.role === "farmer" ? user.id : recipientId;
      if (buyerId === farmerId) return Response.json({ error: "You cannot message yourself." }, { status: 400 });
      const [existing] = await db.select().from(conversations).where(and(eq(conversations.buyerId, buyerId), eq(conversations.farmerId, farmerId), data.productId ? eq(conversations.productId, data.productId) : undefined)).limit(1);
      if (existing) conversationId = existing.id;
      else {
        const [created] = await db.insert(conversations).values({ buyerId, farmerId, productId: data.productId, orderId: data.orderId }).returning();
        conversationId = created.id;
      }
    }
    const body = cleanText(data.body, 3000);
    const [message] = await db.transaction(async (tx) => {
      const [created] = await tx.insert(messages).values({ conversationId: conversationId!, senderId: user.id, body }).returning();
      await tx.update(conversations).set({ lastMessageAt: new Date(), updatedAt: new Date() }).where(eq(conversations.id, conversationId!));
      await tx.insert(notifications).values({ userId: recipientId!, type: "message", title: `Message from ${user.name}`, body: body.slice(0, 180), href: "/dashboard" });
      return [created];
    });
    return Response.json({ message, conversationId }, { status: 201 });
  } catch (error) {
    return authError(error) || Response.json({ error: "Message could not be sent." }, { status: 400 });
  }
}
