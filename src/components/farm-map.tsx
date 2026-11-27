"use client";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";
import Link from "next/link";
import type { MarketplaceProduct } from "@/lib/market";
import { peso } from "@/lib/utils";

const marker = L.divIcon({ className: "", html: `<div class="farm-marker"><span>A</span></div>`, iconSize: [34, 34], iconAnchor: [17, 34], popupAnchor: [0, -32] });
export default function FarmMap({ products }: { products: MarketplaceProduct[] }) {
  const located = products.filter((p) => p.latitude && p.longitude);
  return <MapContainer center={[10.77, 122.52]} zoom={10} scrollWheelZoom={false} className="min-h-[520px]"><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />{located.map((p) => <Marker key={p.id} position={[Number(p.latitude), Number(p.longitude)]} icon={marker}><Popup><div className="min-w-44"><strong>{p.farmName}</strong><p>{p.name}</p><p>{peso(p.price)} / {p.unit}</p><Link href={`/product/${p.id}`} className="font-bold text-green-800 underline">View harvest</Link></div></Popup></Marker>)}{located.length === 0 && <div className="absolute inset-0 z-[500] grid place-items-center bg-white/70 text-sm font-bold">No farm coordinates in these results.</div>}</MapContainer>;
}
