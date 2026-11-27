import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.pexels.com" }],
    formats: ["image/avif", "image/webp"],
  },
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        // Embedded hosted previews must be allowed to render. Standalone production
        // deployments should set ENABLE_FRAME_PROTECTION=true (or a scoped CSP).
        ...(process.env.ENABLE_FRAME_PROTECTION === "true" ? [{ key: "X-Frame-Options", value: "DENY" }] : []),
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
      ],
    }];
  },
};

export default nextConfig;
