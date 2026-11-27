import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva("inline-flex min-h-11 items-center justify-center gap-2 rounded-full text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50", {
  variants: {
    variant: {
      primary: "bg-[#174b35] px-5 text-white shadow-sm hover:-translate-y-0.5 hover:bg-[#0f3927] hover:shadow-lg",
      accent: "bg-[#d9f99d] px-5 text-[#153c2a] hover:-translate-y-0.5 hover:bg-[#c8ef7c]",
      outline: "border border-[#cbd5c8] bg-white/70 px-5 text-[#183c2d] hover:border-[#174b35] hover:bg-white",
      ghost: "px-3 text-[#315445] hover:bg-[#eaf0e5]",
      danger: "bg-red-700 px-5 text-white hover:bg-red-800",
    },
    size: { sm: "min-h-9 px-3 text-xs", default: "", lg: "min-h-13 px-7 text-base", icon: "h-11 w-11 min-h-11 p-0" },
  },
  defaultVariants: { variant: "primary", size: "default" },
});

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}
export function Button({ className, variant, size, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
