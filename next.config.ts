import type { NextConfig } from "next";

const usingEmulators =
  (process.env.NODE_ENV !== "production" || (!!process.env.LOCAL_BUILD && !process.env.VERCEL)) && !!process.env.FIREBASE_AUTH_EMULATOR_HOST;

const config: NextConfig = {
  // The development badge would sit on top of the tab bar. Errors still show.
  devIndicators: false,
  // Keeps screens like Settings ready for an hour, not five minutes. They hold no data of their own.
  experimental: { staleTimes: { static: 3600 } },
  // firebase-admin's `jose` dependency is ESM-only, and Vercel's runtime fails to require() it.
  // Bundling firebase-admin avoids that (it is left external by default).
  transpilePackages: ["firebase-admin"],
  env: {
    NEXT_PUBLIC_USE_EMULATORS: usingEmulators ? "1" : "",
    NEXT_PUBLIC_VERSION: process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.LOCAL_BUILD ?? "",
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Google sign-in opens a popup that must be able to talk back to this page.
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        ],
      },
      // Phones must always see the newest one.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    ];
  },
};

export default config;
