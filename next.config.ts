import type { NextConfig } from 'next';

// SECURITY (2026-11-24 audit): the app shipped with no security headers at
// all. These are basic, safe defaults:
// - nosniff stops the browser guessing a wrong content type.
// - A limited CSP: scripts/styles need 'unsafe-inline' because Next.js
//   emits inline scripts and the app uses inline styles; external images
//   (YouTube thumbnails, og:image) and Supabase/Telegram connections are
//   allowed explicitly. Tighten this further once no inline code remains.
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
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://sdk.minepi.com",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https:",
              "font-src 'self' data:",
              "connect-src 'self' https://*.supabase.co https://api.telegram.org https://www.youtube.com https://challenges.cloudflare.com https://api.minepi.com https://*.minepi.com",
              "frame-src https://challenges.cloudflare.com",
              "frame-ancestors 'self' https://*.pinet.com https://*.minepi.com",
              "base-uri 'self'",
              "form-action 'self'",
            ].join('; '),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
