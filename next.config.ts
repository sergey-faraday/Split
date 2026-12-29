import type { NextConfig } from "next"

/**
 * Scripts and styles are allowed inline because Next.js streams the page data in inline scripts.
 * A nonce would remove `unsafe-inline`, see "Осталось доработать" in the README.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "form-action 'self'",
  "base-uri 'none'",
  "object-src 'none'",
  "frame-ancestors 'none'",
].join("; ")

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // Browsers ignore this header on plain HTTP, so it does not disturb local work.
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  typedRoutes: false,
  // AGENTS.md is written by people: `next dev` must not add its own blocks to it.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    // The largest honest request is an expense for 20 people, about 2 KB.
    serverActions: { bodySizeLimit: "100kb" },
    // One stylesheet of a few kilobytes: inlining it saves a request before the first paint.
    inlineCss: true,
  },
  // The guide of the design system is plain files in public/design, with relative addresses.
  redirects: async () => [
    // One address for everybody: sessions, invites and the check of `Origin` belong to it.
    {
      source: "/:path*",
      has: [{ type: "host", value: "sochtemsya.vercel.app" }],
      destination: "https://sochtemsya.sergeyfaraday.com/:path*",
      permanent: true,
    },
    { source: "/design", destination: "/design/index.html", permanent: false },
  ],
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
}

export default nextConfig
