"use client";
import { useState } from "react";
import { MessageCircle, Minus, Plus, ShoppingBasket } from "lucide-react";
import type { MarketplaceProduct } from "@/lib/market";
import { useCart } from "@/components/cart-provider";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";

export function ProductActions({ product }: { product: MarketplaceProduct }) {
  const [quantity, setQuantity] = useState(1); const { add, setOpen } = useCart();
  const max = Number(product.quantity);
  return <div className="mt-7"><div className="flex flex-col gap-3 sm:flex-row"><div className="flex h-13 items-center justify-between rounded-full border border-[#cbd5c7] bg-white px-2 sm:w-48"><button className="grid h-10 w-10 place-items-center rounded-full hover:bg-stone-100" aria-label="Decrease quantity" onClick={() => setQuantity((q) => Math.max(1, q - 1))}><Minus size={16} /></button><span className="text-sm font-bold">{quantity} {product.unit}</span><button className="grid h-10 w-10 place-items-center rounded-full hover:bg-stone-100" aria-label="Increase quantity" onClick={() => setQuantity((q) => Math.min(max, q + 1))}><Plus size={16} /></button></div><Button size="lg" className="flex-1" disabled={!max || product.status !== "active"} onClick={() => { add(product, quantity); setOpen(true); }}><ShoppingBasket size={18} />Add to harvest basket</Button></div><p className="mt-3 text-xs text-stone-500">Maximum {max} {product.unit}. Final availability is checked again at checkout.</p></div>;
}

export function InquiryForm({ farmerId, productId }: { farmerId: string; productId: string }) {
  const [body, setBody] = useState(""); const [state, setState] = useState<"idle" | "loading" | "sent" | "error">("idle"); const [message, setMessage] = useState("");
  async function submit() { setState("loading"); const response = await fetch("/api/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ recipientId: farmerId, productId, body }) }); const data = await response.json(); if (response.ok) { setState("sent"); setMessage("Your inquiry is in the farmer’s Messages workspace."); setBody(""); } else { setState("error"); setMessage(data.error || "Please sign in to send an inquiry."); } }
  return <div className="mt-4"><Textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Ask about grade, pickup timing, or bulk availability…" /><Button variant="outline" className="mt-3 w-full" disabled={body.trim().length < 2 || state === "loading"} onClick={submit}><MessageCircle size={16} />{state === "loading" ? "Sending…" : "Message farmer"}</Button>{message && <p role="status" className={`mt-2 text-xs ${state === "error" ? "text-red-700" : "text-green-800"}`}>{message}</p>}</div>;
}
