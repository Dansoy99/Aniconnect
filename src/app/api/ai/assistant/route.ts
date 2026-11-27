import { NextRequest } from "next/server";
import { z } from "zod";
import { farmingAnswer } from "@/lib/ai";
import { rateLimit, requestIp, sameOrigin } from "@/lib/security";
export async function POST(req: NextRequest) { if (!sameOrigin(req)) return Response.json({ error: "Invalid origin" }, { status: 403 }); if (!rateLimit(`assistant:${requestIp(req)}`, 15, 60000)) return Response.json({ error: "Please wait before asking another question." }, { status: 429 }); const parsed = z.object({ question: z.string().trim().min(3).max(3000), language: z.enum(["en", "fil", "hil"]).default("en") }).safeParse(await req.json()); if (!parsed.success) return Response.json({ error: "Ask a question between 3 and 3,000 characters." }, { status: 400 }); const result = await farmingAnswer(parsed.data.question, parsed.data.language); return Response.json(result); }
