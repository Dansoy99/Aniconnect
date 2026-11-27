import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { CheckoutForm } from "@/components/checkout-form";
export const dynamic = "force-dynamic";
export default async function CheckoutPage() { const user = await getCurrentUser(); return <main className="page-shell py-10 sm:py-14"><Link href="/marketplace" className="mb-6 inline-flex items-center gap-2 text-xs font-bold text-stone-500 hover:text-green-800"><ArrowLeft size={15} />Continue shopping</Link><div className="mb-9"><p className="section-kicker">Inventory-aware checkout</p><h1 className="mt-3 font-serif text-5xl tracking-[-.04em] text-[#173e2c]">Review your order.</h1></div><CheckoutForm signedIn={!!user} role={user?.role} emailVerified={!!user?.emailVerifiedAt} /></main>; }
