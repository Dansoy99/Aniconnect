"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Minus, Plus, ShoppingBasket, Trash2, X } from "lucide-react";
import Link from "next/link";
import type { MarketplaceProduct } from "@/lib/market";
import { peso } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export type CartLine = Pick<MarketplaceProduct, "id" | "name" | "price" | "unit" | "quantity" | "imageUrl" | "farmerId" | "farmName" | "municipality" | "deliveryAvailable" | "deliveryFee"> & { orderQuantity: number };
type CartContextValue = { items: CartLine[]; count: number; subtotal: number; open: boolean; setOpen: (v: boolean) => void; add: (p: MarketplaceProduct, quantity?: number) => void; update: (id: string, quantity: number) => void; remove: (id: string) => void; clear: () => void; hydrated: boolean };
const CartContext = createContext<CartContextValue | null>(null);

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be inside CartProvider");
  return value;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState("");
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("aniconnect-cart-v1") || "[]") as CartLine[];
      setItems(saved.filter((item) => item && typeof item.id === "string" && item.orderQuantity > 0).slice(0, 30));
    } catch { localStorage.removeItem("aniconnect-cart-v1"); }
    setHydrated(true);
  }, []);
  useEffect(() => { if (hydrated) localStorage.setItem("aniconnect-cart-v1", JSON.stringify(items)); }, [items, hydrated]);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(""), 3200); return () => clearTimeout(timer); }, [toast]);
  const add = useCallback((p: MarketplaceProduct, quantity = 1) => {
    setItems((current) => {
      const existing = current.find((item) => item.id === p.id);
      if (existing) return current.map((item) => item.id === p.id ? { ...item, quantity: p.quantity, price: p.price, orderQuantity: Math.min(Number(p.quantity), item.orderQuantity + quantity) } : item);
      return [...current, { id: p.id, name: p.name, price: p.price, unit: p.unit, quantity: p.quantity, imageUrl: p.imageUrl, farmerId: p.farmerId, farmName: p.farmName, municipality: p.municipality, deliveryAvailable: p.deliveryAvailable, deliveryFee: p.deliveryFee, orderQuantity: Math.min(Number(p.quantity), quantity) }];
    });
    setToast(`${p.name} added to your basket`);
  }, []);
  const update = useCallback((id: string, quantity: number) => setItems((current) => current.map((item) => item.id === id ? { ...item, orderQuantity: Math.max(1, Math.min(Number(item.quantity), quantity)) } : item)), []);
  const value = useMemo<CartContextValue>(() => ({ items, count: items.reduce((s, i) => s + i.orderQuantity, 0), subtotal: items.reduce((s, i) => s + Number(i.price) * i.orderQuantity, 0), open, setOpen, add, update, remove: (id) => setItems((current) => current.filter((i) => i.id !== id)), clear: () => setItems([]), hydrated }), [items, open, add, update, hydrated]);
  return <CartContext.Provider value={value}>{children}<CartDrawer /><AnimatePresence>{toast && <motion.div role="status" initial={{ opacity: 0, y: 20, scale: .96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10 }} className="fixed bottom-5 left-1/2 z-[100] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl bg-[#173f2d] px-4 py-3 text-sm font-medium text-white shadow-2xl"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-lime-300 text-green-950"><Check size={16} /></span>{toast}</motion.div>}</AnimatePresence></CartContext.Provider>;
}

function CartDrawer() {
  const { items, open, setOpen, subtotal, update, remove } = useCart();
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [open]);
  return <AnimatePresence>{open && <><motion.button aria-label="Close basket" className="fixed inset-0 z-[70] bg-[#0d241a]/45 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} /><motion.aside role="dialog" aria-modal="true" aria-label="Your harvest basket" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 28, stiffness: 300 }} className="fixed inset-y-0 right-0 z-[80] flex w-full max-w-md flex-col bg-[#faf9f4] shadow-2xl">
    <div className="flex items-center justify-between border-b border-[#dfe4da] px-5 py-5"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#6c7a6c]">Your selection</p><h2 className="font-serif text-2xl text-[#183e2c]">Harvest basket</h2></div><Button variant="ghost" size="icon" aria-label="Close basket" onClick={() => setOpen(false)}><X /></Button></div>
    <div className="flex-1 overflow-y-auto p-5">{items.length === 0 ? <div className="grid h-full place-items-center text-center"><div><span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#e9efe2] text-[#41624d]"><ShoppingBasket /></span><h3 className="mt-4 font-serif text-2xl">Your basket is empty</h3><p className="mx-auto mt-2 max-w-xs text-sm text-stone-600">Discover produce from local farms and choose exactly how much you need.</p><Link href="/marketplace" onClick={() => setOpen(false)} className="mt-5 inline-flex font-bold text-green-800 underline underline-offset-4">Browse the marketplace</Link></div></div> : <div className="space-y-3">{items.map((item) => <motion.div layout key={item.id} className="rounded-2xl border border-[#e0e5db] bg-white p-3"><div className="flex gap-3">{item.imageUrl ? <img src={item.imageUrl} alt="" className="h-20 w-20 rounded-xl object-cover" /> : <div className="h-20 w-20 rounded-xl bg-[#e7eee1]" />}<div className="min-w-0 flex-1"><div className="flex justify-between gap-2"><div><Link href={`/product/${item.id}`} onClick={() => setOpen(false)} className="line-clamp-1 font-bold text-[#1b3e2d] hover:underline">{item.name}</Link><p className="mt-1 text-xs text-stone-500">{item.farmName}</p></div><button aria-label={`Remove ${item.name}`} onClick={() => remove(item.id)} className="text-stone-400 hover:text-red-700"><Trash2 size={16} /></button></div><p className="mt-2 text-sm font-bold">{peso(item.price)} <span className="font-normal text-stone-500">/ {item.unit}</span></p></div></div><div className="mt-3 flex items-center justify-between"><div className="flex items-center rounded-full border border-stone-200"><button className="grid h-8 w-8 place-items-center" onClick={() => update(item.id, item.orderQuantity - 1)} aria-label="Decrease quantity"><Minus size={14} /></button><span className="min-w-16 text-center text-xs font-bold">{item.orderQuantity} {item.unit}</span><button className="grid h-8 w-8 place-items-center" onClick={() => update(item.id, item.orderQuantity + 1)} aria-label="Increase quantity"><Plus size={14} /></button></div><span className="text-sm font-bold">{peso(Number(item.price) * item.orderQuantity)}</span></div></motion.div>)}</div>}</div>
    {items.length > 0 && <div className="border-t border-[#dfe4da] bg-white p-5"><div className="mb-4 flex justify-between"><span className="text-sm text-stone-600">Produce subtotal</span><strong className="font-serif text-2xl">{peso(subtotal)}</strong></div><Link href="/checkout" onClick={() => setOpen(false)} className="flex min-h-12 items-center justify-center rounded-full bg-[#174b35] px-5 font-bold text-white hover:bg-[#0f3927]">Review & checkout</Link><p className="mt-3 text-center text-[11px] leading-4 text-stone-500">Stock is checked again at checkout. No online payment is collected.</p></div>}
  </motion.aside></>}</AnimatePresence>;
}
