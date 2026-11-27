import { NextRequest } from "next/server";
import { z } from "zod";
import { authError, requireUser } from "@/lib/auth";
import { generateProductDescription } from "@/lib/ai";
import { sameOrigin } from "@/lib/security";
export async function POST(req: NextRequest) { if (!sameOrigin(req)) return Response.json({ error: "Invalid origin" }, { status: 403 }); try { await requireUser(["farmer"]); const data = z.object({ name: z.string().trim().min(2).max(120), unit: z.string().trim().min(1).max(20), harvestDate: z.string().date(), location: z.string().trim().max(120).optional(), notes: z.string().trim().max(800).optional() }).parse(await req.json()); return Response.json(await generateProductDescription(data)); } catch (error) { return authError(error) || Response.json({ error: "Add product name, unit and harvest date before generating a draft." }, { status: 400 }); } }
