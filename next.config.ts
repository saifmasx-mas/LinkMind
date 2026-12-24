import type { NextConfig } from 'next';

// SECURITY (2026-11-24 audit): the app shipped with no security headers at
// all. These are basic, safe defaults:
// - nosniff stops the browser guessing a wrong content type.
// - The Content-Security-Policy itself is set per request by
//   middleware.ts (lib/csp.ts, pi variant) with a fresh nonce, so
//   script-src no longer needs 'unsafe-inline'. It is deliberately not
//   duplicated here: two CSP headers would both apply.
// - Cloudflare Turnstile (2026-11-25): the "are you a robot" widget loads
//   its script, iframe and verification requests from
//   https://challenges.cloudflare.com, so that origin is allowed in
//   script-src, frame-src and connect-src. Without it the browser blocks
//   the widget and the login page shows an empty space instead of the
//   human check (PR #2 regression).
// - Pi Network (2026-12-08): the Pi SDK script loads from
//   https://sdk.minepi.com and the SDK talks to https://api.minepi.com,
//   so both origins are allowed in script-src and connect-src. Without
//   them the browser blocks the SDK, window.Pi stays undefined and the
//   «Sign in with Pi» button does nothing in Pi Browser.
// - Pi Network (2026-12-08 — نسخة Pi فقط): متصفح Pi يحمّل التطبيقات
//   المسجلة داخل إطار خاص به، لذلك حُذفت هنا حمايتا التأطير
//   (X-Frame-Options: DENY و frame-ancestors 'none') — معهما يرفض
//   Chromium تحميل الموقع أصلاً بخطأ net::ERR_BLOCKED_BY_RESPONSE.
//   الموقع الرئيسي يحتفظ بالحمايتين كما هما.
const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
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
