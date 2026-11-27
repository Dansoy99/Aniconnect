import type { Metadata } from "next";
import { MarketplaceBrowser } from "@/components/marketplace-browser";
import { getCategories, getMunicipalities, listProducts } from "@/lib/market";
export const metadata: Metadata = { title: "Marketplace", description: "Search farmer-direct produce by crop, location, price and harvest date." };
export const dynamic = "force-dynamic";
export default async function MarketplacePage() {
  const [initial, categories, municipalities] = await Promise.all([listProducts({ limit: 9 }), getCategories(), getMunicipalities()]);
  return <main><section className="border-b border-[#e0e5db] bg-[#eef1e6]"><div className="page-shell py-12 sm:py-16"><p className="section-kicker">Iloilo harvest marketplace</p><div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"><h1 className="max-w-3xl font-serif text-5xl leading-[.95] tracking-[-.04em] text-[#173e2c] sm:text-7xl">Buy with the farm<br />still in view.</h1><p className="max-w-md text-sm leading-6 text-stone-600">Compare available stock, units, harvest dates and farm locations. Your basket is checked against live inventory before an order is created.</p></div></div></section><div className="page-shell py-10 sm:py-14"><MarketplaceBrowser initial={initial} categories={categories} municipalities={municipalities} /></div></main>;
}
