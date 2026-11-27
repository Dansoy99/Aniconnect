"use client";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, ShoppingBasket, X } from "lucide-react";
import { useCart } from "@/components/cart-provider";

export function CartButton() {
  const { count, setOpen } = useCart();
  return <button onClick={() => setOpen(true)} className="relative grid h-11 w-11 place-items-center rounded-full text-[#254c39] transition hover:bg-[#e7ede1]" aria-label={`Open basket with ${count} items`}><ShoppingBasket size={21} /><AnimatePresence>{count > 0 && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-[#d8f79d] px-1 text-[10px] font-black text-[#173e2c]">{count > 99 ? "99+" : count}</motion.span>}</AnimatePresence></button>;
}

export function MobileMenu({ user }: { user: { name: string; role: string } | null }) {
  const [open, setOpen] = useState(false);
  return <><button className="grid h-11 w-11 place-items-center rounded-full hover:bg-[#e7ede1] lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></button><AnimatePresence>{open && <motion.div className="fixed inset-0 z-[90] bg-[#173e2c] p-6 text-white lg:hidden" initial={{ clipPath: "circle(0% at 95% 5%)" }} animate={{ clipPath: "circle(150% at 95% 5%)" }} exit={{ clipPath: "circle(0% at 95% 5%)" }} transition={{ duration: .45 }}><div className="flex items-center justify-between"><span className="font-serif text-2xl">AniConnect</span><button onClick={() => setOpen(false)} className="grid h-11 w-11 place-items-center rounded-full border border-white/25" aria-label="Close menu"><X /></button></div><nav className="mt-16 flex flex-col gap-2">{[["Marketplace", "/marketplace"], ["Harvest calendar", "/harvests"], ["Price watch", "/prices"], ["Farmer resources", "/resources"], ["AI farming assistant", "/assistant"]].map(([label, href], i) => <motion.div key={href} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .1 + i * .05 }}><Link onClick={() => setOpen(false)} href={href} className="border-b border-white/15 py-4 font-serif text-4xl">{label}</Link></motion.div>)}</nav><Link onClick={() => setOpen(false)} href={user ? "/dashboard" : "/auth"} className="mt-10 flex min-h-12 items-center justify-center rounded-full bg-lime-300 font-bold text-green-950">{user ? `${user.name.split(" ")[0]}’s dashboard` : "Sign in or create account"}</Link></motion.div>}</AnimatePresence></>;
}
