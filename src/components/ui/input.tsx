import * as React from "react";
import { cn } from "@/lib/utils";
export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn("min-h-11 w-full rounded-xl border border-[#d4dcd0] bg-white px-3.5 py-2.5 text-sm text-[#193a2b] outline-none transition placeholder:text-[#819086] focus:border-[#2f6b4d] focus:ring-3 focus:ring-[#dfead7] disabled:bg-stone-100", className)} {...props} />;
}
export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn("min-h-11 w-full rounded-xl border border-[#d4dcd0] bg-white px-3.5 py-2.5 text-sm text-[#193a2b] outline-none focus:border-[#2f6b4d] focus:ring-3 focus:ring-[#dfead7]", className)} {...props} />;
}
export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("w-full rounded-xl border border-[#d4dcd0] bg-white px-3.5 py-2.5 text-sm text-[#193a2b] outline-none placeholder:text-[#819086] focus:border-[#2f6b4d] focus:ring-3 focus:ring-[#dfead7]", className)} {...props} />;
}
export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-1.5 block text-xs font-bold text-[#365345]", className)} {...props} />;
}
