import type { NextConfig } from 'next';

// SECURITY (2026-11-24 audit): the app shipped with no security headers at
// all. These are basic, safe defaults:
// - frame-ancestors 'none' (+ X-Frame-Options DENY) stops clickjacking.
// - nosniff stops the browser guessing a wrong content type.
// - The Content-Security-Policy itself is set per request by
//   middleware.ts (lib/csp.ts) with a fresh nonce, so script-src no
//   longer needs 'unsafe-inline'. It is deliberately not duplicated
//   here: two CSP headers would both apply and the static one would
//   block the nonce scripts.
// - Cloudflare Turnstile (2026-11-25): the "are you a robot" widget loads
//   its script, iframe and verification requests from
//   https://challenges.cloudflare.com, so that origin is allowed in
//   script-src, frame-src and connect-src. Without it the browser blocks
//   the widget and the login page shows an empty space instead of the
//   human check (PR #2 regression).
const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
