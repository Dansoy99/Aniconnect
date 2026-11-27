import { NextRequest } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { marketPrices } from "@/db/schema";
import { rateLimit, requestIp, sameOrigin } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return Response.json({ error: "Invalid origin" }, { status: 403 });
  if (!rateLimit(`price-insight:${requestIp(req)}`, 10, 60000)) return Response.json({ error: "Please wait before requesting another insight." }, { status: 429 });
  const parsed = z.object({ productName: z.string().trim().min(2).max(120), sourceType: z.string().optional() }).safeParse(await req.json());
  if (!parsed.success) return Response.json({ error: "Choose a product with recorded prices." }, { status: 400 });
  const { productName, sourceType } = parsed.data;
  const rows = await db.select().from(marketPrices).where(and(eq(marketPrices.productName, productName), sourceType && sourceType !== "all" ? eq(marketPrices.sourceType, sourceType) : undefined)).orderBy(asc(marketPrices.recordedAt)).limit(104);
  if (rows.length < 2) return Response.json({ error: "At least two records with the same provenance are needed for a meaningful comparison." }, { status: 422 });
  const values = rows.map((r) => Number(r.price)); const first = values[0]; const last = values.at(-1)!; const change = (last - first) / first * 100; const average = values.reduce((a, b) => a + b, 0) / values.length;
  const movements = values.slice(1).map((v, i) => (v - values[i]) / values[i] * 100); const largest = movements.reduce((best, value, i) => Math.abs(value) > Math.abs(best.value) ? { value, index: i + 1 } : best, { value: 0, index: 1 });
  const demo = rows.some((r) => r.sourceType === "illustrative_demo");
  const fallback = `Across ${rows.length} recorded ${demo ? "ILLUSTRATIVE DEMO " : ""}points for ${productName}, the price moved ${change >= 0 ? "up" : "down"} ${Math.abs(change).toFixed(1)}%, from ₱${first.toFixed(2)} to ₱${last.toFixed(2)} per ${rows.at(-1)!.unit}. The mean of these records is ₱${average.toFixed(2)}. The largest adjacent movement was ${Math.abs(largest.value).toFixed(1)}% around ${rows[largest.index].recordedAt.toISOString().slice(0, 10)}; this identifies a change to investigate, not its cause. This is descriptive analysis, not a forecast${demo ? ", and fictional demo values are not market evidence" : ""}.`;
  if (process.env.OPENAI_API_KEY) {
    try {
      const evidence = rows.map((r) => ({ price: r.price, unit: r.unit, municipality: r.municipality, recordedAt: r.recordedAt, sourceType: r.sourceType, sourceName: r.sourceName }));
      const response = await fetch("https://api.openai.com/v1/chat/completions", { method: "POST", headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: process.env.OPENAI_MODEL || "gpt-4o-mini", temperature: .1, messages: [{ role: "system", content: "Analyze only the supplied agricultural price records in at most 3 sentences. Never invent history, causes, demand or future prices. Separate descriptive change from speculation. If any record is illustrative_demo, lead with that warning. Do not provide a numerical forecast." }, { role: "user", content: JSON.stringify({ productName, evidence }) }] }) });
      if (!response.ok) throw new Error("Provider unavailable"); const data = await response.json() as { choices?: { message?: { content?: string } }[] }; const analysis = data.choices?.[0]?.message?.content;
      if (analysis) return Response.json({ analysis, mode: "ai_provider", pointCount: rows.length, warning: demo ? "Includes fictional demo records; not real market evidence." : null });
    } catch { /* honest statistical fallback below */ }
  }
  return Response.json({ analysis: fallback, mode: "rule_based_statistics", pointCount: rows.length, warning: demo ? "Includes fictional demo records; not real market evidence." : null });
}
