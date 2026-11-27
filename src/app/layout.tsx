import type { Metadata, Viewport } from "next";
import "./globals.css";
import "leaflet/dist/leaflet.css";
import { CartProvider } from "@/components/cart-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: { default: "AniConnect — From Filipino Farms to Every Filipino Table", template: "%s · AniConnect" },
  description: "Discover fresh local produce, upcoming harvests and farmer-direct agricultural supply in Iloilo, Philippines.",
  applicationName: "AniConnect",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#173e2c" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><CartProvider><SiteHeader />{children}<SiteFooter /></CartProvider></body></html>;
}
