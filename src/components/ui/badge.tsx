import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";
export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full border border-[#d8e0d3] bg-[#f2f5ed] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#41604e]", className)} {...props} />;
}
