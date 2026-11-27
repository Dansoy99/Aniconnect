import Link from "next/link";
import { Leaf, ShoppingBasket } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { CartButton, MobileMenu } from "@/components/header-client";

export async function SiteHeader() {
  const user = await getCurrentUser();
  return <header className="sticky top-0 z-50 border-b border-[#dce2d7]/80 bg-[#faf9f4]/90 backdrop-blur-xl">
    <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
      <Link href="/" className="flex items-center gap-2.5" aria-label="AniConnect home"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#194c36] text-[#dcf5a8]"><Leaf size={21} strokeWidth={2.2} /></span><span><span className="block font-serif text-[23px] font-bold leading-none tracking-[-.03em] text-[#173e2c]">AniConnect</span><span className="hidden text-[8px] font-bold uppercase tracking-[.18em] text-[#6a796e] sm:block">Farms to every Filipino table</span></span></Link>
      <nav className="hidden items-center gap-7 lg:flex" aria-label="Main navigation"><Link className="nav-link" href="/marketplace">Marketplace</Link><Link className="nav-link" href="/harvests">Harvest calendar</Link><Link className="nav-link" href="/prices">Price watch</Link><Link className="nav-link" href="/resources">Farmer resources</Link></nav>
      <div className="flex items-center gap-1.5"><CartButton /><div className="hidden sm:block">{user ? <Link href="/dashboard" className="inline-flex min-h-10 items-center rounded-full bg-[#194c36] px-4 text-xs font-bold text-white">Open dashboard</Link> : <Link href="/auth" className="inline-flex min-h-10 items-center rounded-full border border-[#bfcbbf] px-4 text-xs font-bold text-[#234735] hover:bg-white">Sign in</Link>}</div><MobileMenu user={user ? { name: user.name, role: user.role } : null} /></div>
    </div>
  </header>;
}
