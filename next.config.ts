import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // This app lives in a subfolder of a larger repo (sibling lockfiles exist)
  // - pin Turbopack's root here to silence the warning.
  turbopack: {
    root: path.resolve(process.cwd()),
  },
  // Serverless-compatible: no long-running processes in request handlers.
  // Heavy AI / PDF / bulk jobs should be moved to background workers (see README).
  serverExternalPackages: ["@prisma/client", ".prisma/client", "pg", "pg-cloudflare", "pdfjs-dist"],
  // NOTE: `images.remotePatterns` is intentionally not configured.
  //
  // Every `next/image` usage in this app renders a local asset (`/Logo.png`),
  // and the only component that accepts a caller-supplied `src`
  // (`src/components/ui/Avatar.tsx`) is never given one. A wildcard host here
  // would expose `/_next/image` as an open proxy that fetches arbitrary URLs
  // (SSRF-adjacent, and an easy bandwidth/CPU amplifier).
  //
  // If a genuinely remote image is ever introduced, add that specific host:
  //   images: { remotePatterns: [{ protocol: "https", hostname: "cdn.example.com" }] }
  async redirects() {
    return [
      {
        source: "/explorer",
        destination: "/explorers",
        permanent: true,
      },
      {
        source: "/live-speaking",
        destination: "/voice",
        permanent: true,
      },
      {
        source: "/resume-interview",
        destination: "/studio",
        permanent: true,
      },
      {
        source: "/wordlab",
        destination: "/voice",
        permanent: true,
      },
      {
        source: "/workspace/career-score",
        destination: "/career-score",
        permanent: true,
      },
      {
        source: "/workspace",
        destination: "/dashboard",
        permanent: true,
      },
      {
        source: "/workspace/:path*",
        destination: "/dashboard",
        permanent: true,
      },
      {
        source: "/assessment",
        destination: "/aptitude",
        permanent: true,
      },
      {
        source: "/assessment/:path*",
        destination: "/aptitude",
        permanent: true,
      },
      {
        source: "/admin/question-generator",
        destination: "/admin?tab=questionGen",
        permanent: true,
      },
    ];
  },
  async headers() {
    const isDev = process.env.NODE_ENV !== "production";

    // React dev + Turbopack HMR need `eval()` (reconstructing callstacks,
    // fast refresh) and websocket/blob workers. Production React never uses
    // eval(), so keep the strict policy there.
    // Google AdSense (pagead2.googlesyndication.com, googleads.g.doubleclick.net) is whitelisted across script, frame, connect, and img.
    // Voice runs on Gemini Live through the same-origin relay
    // (/api/voice/live-ws); the Google WebSocket dial happens server-side, so
    // no third-party AI/TTS origins are whitelisted for the browser.
    const csp = isDev
      ? "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline' https://checkout.razorpay.com https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.google.com https://*.adtrafficquality.google https://*.doubleclick.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.adtrafficquality.google; font-src 'self' data:; connect-src 'self' ws: wss: http: https: https://api.razorpay.com https://lumberjack.razorpay.com https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.google.com https://*.doubleclick.net https://*.adtrafficquality.google; media-src 'self' blob: data:; worker-src 'self' blob:; frame-src https://api.razorpay.com https://googleads.g.doubleclick.net https://*.googlesyndication.com https://*.google.com https://*.adtrafficquality.google https://*.doubleclick.net; object-src 'none'; base-uri 'self'; form-action 'self';"
      : "default-src 'self'; script-src 'self' 'unsafe-inline' https://checkout.razorpay.com https://www.google.com https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.doubleclick.net https://*.adtrafficquality.google; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.adtrafficquality.google; font-src 'self' data:; connect-src 'self' https://api.razorpay.com https://lumberjack.razorpay.com https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.google.com https://*.doubleclick.net https://*.adtrafficquality.google; media-src 'self' blob: data:; worker-src 'self' blob:; frame-src https://api.razorpay.com https://googleads.g.doubleclick.net https://*.googlesyndication.com https://*.google.com https://*.adtrafficquality.google https://*.doubleclick.net; object-src 'none'; base-uri 'self'; form-action 'self';";

    const globalHeaders: { key: string; value: string }[] = [
      { key: "Content-Security-Policy", value: csp },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      // HSTS on http://localhost can pin the dev host to https and break
      // local dev - only send in production.
      ...(isDev
        ? []
        : [
            {
              key: "Strict-Transport-Security",
              value: "max-age=31536000; includeSubDomains; preload",
            },
          ]),
    ];

    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "X-Request-ID", value: "next" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      {
        source: "/:path*",
        headers: globalHeaders,
      },
    ];
  },
};

export default nextConfig;
