"use client";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, BadgeCheck, CalendarDays, MapPin, Plus } from "lucide-react";
import type { MarketplaceProduct } from "@/lib/market";
import { peso, shortDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { useCart } from "@/components/cart-provider";

export function ProductCard({ product, compact = false }: { product: MarketplaceProduct; compact?: boolean }) {
  const { add } = useCart();
  const available = Number(product.quantity) > 0 && product.status === "active";
  return <motion.article layout whileHover={{ y: -5 }} transition={{ duration: .25 }} className="group overflow-hidden rounded-[22px] border border-[#dfe5da] bg-white shadow-[0_1px_0_rgba(20,54,37,.03)] hover:shadow-[0_18px_50px_rgba(30,60,40,.10)]">
    <Link href={`/product/${product.id}`} className={`relative block overflow-hidden bg-[#e9ede4] ${compact ? "aspect-[4/3]" : "aspect-[1.12]"}`}>
      {product.imageUrl ? <Image src={product.imageUrl} alt={product.imageAlt || product.name} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover transition duration-700 group-hover:scale-[1.045]" /> : <div className="grid h-full place-items-center font-serif text-2xl text-green-800">Fresh harvest</div>}
      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5"><Badge className="border-white/40 bg-white/90 text-[#274c38] backdrop-blur">{product.categoryName}</Badge>{product.isDemo && <Badge className="border-amber-200 bg-amber-50/95 text-amber-900">Demo listing</Badge>}</div>
      <span className="absolute bottom-3 right-3 grid h-9 w-9 translate-y-2 place-items-center rounded-full bg-white text-green-900 opacity-0 shadow-lg transition group-hover:translate-y-0 group-hover:opacity-100"><ArrowUpRight size={18} /></span>
    </Link>
    <div className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3"><div><Link href={`/product/${product.id}`} className="font-serif text-[22px] font-bold leading-tight text-[#173e2c] hover:underline">{product.name}</Link><p className="mt-2 flex items-center gap-1.5 text-xs text-[#66776b]"><MapPin size={13} />{product.municipality}, {product.province}</p></div><div className="shrink-0 text-right"><strong className="block font-serif text-[21px] text-[#173e2c]">{peso(product.price)}</strong><span className="text-[11px] text-stone-500">per {product.unit}</span></div></div>
      {!compact && <p className="mt-3 line-clamp-2 text-[13px] leading-5 text-[#647268]">{product.description}</p>}
      <div className="mt-4 flex items-center justify-between border-t border-[#edf0e9] pt-3"><div className="min-w-0"><p className="truncate text-xs font-bold text-[#3d5849]">{product.farmName}</p><p className="mt-1 flex items-center gap-1 text-[11px] text-stone-500">{product.verificationStatus === "verified" && <BadgeCheck size={13} className="text-green-700" />}{product.isDemo ? "Demo verified profile" : product.verificationStatus === "verified" ? "Admin reviewed" : "Verification pending"}</p></div><span className="ml-2 shrink-0 text-[11px] font-semibold text-[#5e7164]">{Number(product.quantity).toLocaleString()} {product.unit} left</span></div>
      <div className="mt-4 flex items-center gap-2"><span className="flex min-w-0 flex-1 items-center gap-1.5 text-[11px] text-stone-500"><CalendarDays size={13} className="shrink-0" />Harvest {shortDate(product.harvestDate)}</span><button disabled={!available} onClick={() => add(product)} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#194c36] px-4 text-xs font-bold text-white transition hover:bg-[#0e3725] disabled:bg-stone-300" aria-label={`Add ${product.name} to basket`}><Plus size={16} />{available ? "Add" : "Unavailable"}</button></div>
    </div>
  </motion.article>;
}
