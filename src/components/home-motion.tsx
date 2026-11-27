"use client";
import { useRef, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowDown, ArrowRight, Check, MapPin, Sprout } from "lucide-react";

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imageY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 150]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.04, reduce ? 1.04 : 1.18]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 100]);
  const opacity = useTransform(scrollYProgress, [0, .8], [1, reduce ? 1 : 0]);
  return <section ref={ref} className="relative min-h-[calc(100svh-72px)] overflow-hidden bg-[#123a29] text-white">
    <motion.div style={{ y: imageY, scale }} className="absolute inset-0"><Image src="https://images.pexels.com/photos/15830193/pexels-photo-15830193.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1400&w=2200" alt="Farmers standing together in a lush green field" fill priority sizes="100vw" className="object-cover object-center" /></motion.div>
    <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(8,39,25,.94)_0%,rgba(9,43,27,.78)_42%,rgba(9,35,23,.18)_78%,rgba(9,35,23,.3)_100%)]" />
    <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(8,34,22,.7),transparent_45%)]" />
    <motion.div style={{ y: textY, opacity }} className="page-shell relative flex min-h-[calc(100svh-72px)] flex-col justify-center py-16">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .15 }} className="mb-6 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[.22em] text-lime-200"><span className="h-px w-8 bg-lime-300" />From Filipino farms to every Filipino table</motion.div>
      <h1 className="max-w-[930px] font-serif text-[clamp(3.6rem,8.3vw,8.3rem)] font-medium leading-[.85] tracking-[-.055em]">
        <span className="block overflow-hidden pb-2"><motion.span className="block" initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ duration: .9, ease: [.22, 1, .36, 1] }}>Good food starts</motion.span></span>
        <span className="block overflow-hidden pb-3 text-[#dcf5a8]"><motion.span className="block" initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ duration: .9, delay: .12, ease: [.22, 1, .36, 1] }}>closer to home.</motion.span></span>
      </h1>
      <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .55, duration: .6 }} className="mt-6 max-w-lg text-[15px] leading-7 text-green-50/80 sm:text-lg">Buy directly from local growers. See the farm, the harvest date and the available stock—before you fill your basket.</motion.p>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .68 }} className="mt-8 flex flex-col gap-3 sm:flex-row"><Link href="/marketplace" className="group inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-[#dcf5a8] px-7 text-sm font-extrabold text-[#173e2c] transition hover:bg-white">Shop today’s harvest <ArrowRight size={18} className="transition group-hover:translate-x-1" /></Link><Link href="/auth?role=farmer" className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full border border-white/35 bg-white/5 px-7 text-sm font-bold text-white backdrop-blur transition hover:bg-white/15"><Sprout size={18} /> I’m a farmer</Link></motion.div>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} className="mt-12 flex flex-wrap gap-x-6 gap-y-2 text-[11px] font-semibold text-green-50/65"><span className="flex items-center gap-2"><Check size={14} className="text-lime-300" /> Farmer-direct listings</span><span className="flex items-center gap-2"><Check size={14} className="text-lime-300" /> Pickup or farmer delivery</span><span className="flex items-center gap-2"><MapPin size={14} className="text-lime-300" /> Piloting in Iloilo</span></motion.div>
    </motion.div>
    <motion.div animate={reduce ? {} : { y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 2 }} className="absolute bottom-6 right-6 hidden items-center gap-2 text-[10px] font-bold uppercase tracking-[.2em] text-white/60 md:flex">Scroll to cultivate <ArrowDown size={15} /></motion.div>
  </section>;
}

const steps = [
  { n: "01", title: "A grower lists the harvest", copy: "Price, unit, location, stock and harvest date stay attached to every listing. Upcoming crops can be forecast before they are ready." },
  { n: "02", title: "A buyer makes a clear order", copy: "Households fill a basket. Restaurants request volume quotations. Inventory is reserved safely while the farmer reviews the request." },
  { n: "03", title: "The farm fulfills directly", copy: "The grower accepts, prepares and schedules pickup or delivery. Both sides see the same status, messages and receipt." },
];
export function SupplyChainScene() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const leftX = useTransform(scrollYProgress, [0, .45, .8], [reduce ? 0 : -260, 0, reduce ? 0 : 90]);
  const rightX = useTransform(scrollYProgress, [0, .45, .8], [reduce ? 0 : 260, 0, reduce ? 0 : -90]);
  const middleScale = useTransform(scrollYProgress, [.25, .6, 1], [1, 1.06, .96]);
  const rotateLeft = useTransform(scrollYProgress, [0, .55], [reduce ? 0 : -8, 0]);
  const rotateRight = useTransform(scrollYProgress, [0, .55], [reduce ? 0 : 8, 0]);
  return <section ref={ref} id="how-it-works" className="relative min-h-[150vh] bg-[#143e2c] text-white"><div className="sticky top-[72px] flex min-h-[calc(100vh-72px)] items-center overflow-hidden py-16"><div className="page-shell w-full"><div className="grid gap-8 lg:grid-cols-[.65fr_1.35fr] lg:items-end"><div><p className="section-kicker !text-lime-200">A shorter chain</p><h2 className="mt-5 font-serif text-5xl leading-[.95] tracking-[-.04em] md:text-7xl">One harvest.<br /><em className="font-normal text-lime-200">Three clear steps.</em></h2></div><p className="max-w-md text-sm leading-6 text-green-50/65 lg:justify-self-end">AniConnect is designed around real farm constraints: inventory changes, orders need approval, delivery coverage varies, and cash remains part of the workflow.</p></div><div className="relative mt-12 grid gap-4 md:grid-cols-3">{steps.map((step, i) => <motion.article key={step.n} style={{ x: i === 0 ? leftX : i === 2 ? rightX : 0, rotate: i === 0 ? rotateLeft : i === 2 ? rotateRight : 0, scale: i === 1 ? middleScale : 1 }} className={`rounded-[26px] border p-6 backdrop-blur md:min-h-64 ${i === 1 ? "border-lime-200/50 bg-lime-200 text-green-950" : "border-white/15 bg-white/[.07]"}`}><span className={`font-serif text-5xl ${i === 1 ? "text-green-800/30" : "text-lime-200/35"}`}>{step.n}</span><h3 className="mt-8 font-serif text-2xl font-bold">{step.title}</h3><p className={`mt-3 text-sm leading-6 ${i === 1 ? "text-green-950/70" : "text-green-50/60"}`}>{step.copy}</p></motion.article>)}</div></div></div></section>;
}

export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return <motion.div className={className} initial={{ opacity: 0, y: 45, clipPath: "inset(0 0 18% 0)" }} whileInView={{ opacity: 1, y: 0, clipPath: "inset(0 0 0% 0)" }} viewport={{ once: true, amount: .15 }} transition={{ duration: .75, delay, ease: [.22, 1, .36, 1] }}>{children}</motion.div>;
}
