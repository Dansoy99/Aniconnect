import { desc } from "drizzle-orm";
import { db } from "@/db";
import { marketPrices, orderItems, searchEvents } from "@/db/schema";
import { listProducts } from "@/lib/market";
import { PriceExplorer } from "@/components/price-explorer";
export const dynamic = "force-dynamic";
export default async function PricesPage() {
  const [priceRows, listingRows, searches, items] = await Promise.all([db.select().from(marketPrices).orderBy(desc(marketPrices.recordedAt)).limit(300), listProducts({ limit: 48 }), db.select().from(searchEvents).orderBy(desc(searchEvents.createdAt)).limit(200), db.select().from(orderItems).limit(300)]);
  const counts = new Map<string, number>(); searches.forEach((s) => { const term = s.query.replace(/bulk/i, "").trim(); if (term) counts.set(term, (counts.get(term) || 0) + 1); }); items.forEach((i) => counts.set(i.productName, (counts.get(i.productName) || 0) + 1));
  const demand = [...counts.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count).slice(0, 6); if (!demand.length) demand.push({ label: "No signals yet", count: 1 });
  return <main><section className="bg-[#173e2c] text-white"><div className="page-shell py-14 sm:py-20"><p className="section-kicker !text-lime-200">AniConnect Price Watch</p><div className="mt-5 grid gap-8 lg:grid-cols-2 lg:items-end"><h1 className="font-serif text-5xl leading-[.95] tracking-[-.04em] sm:text-7xl">Look beyond<br />the number.</h1><p className="max-w-lg text-sm leading-7 text-green-50/65">Compare actual farmer listings and sourced reference records without confusing them with fictional demo data. Every chart keeps its unit, location, date and provenance in view.</p></div></div></section><div className="page-shell py-10 sm:py-14"><PriceExplorer prices={priceRows.map((p) => ({ ...p, recordedAt: p.recordedAt.toISOString() }))} listings={listingRows.products} demand={demand} /></div></main>;
}
