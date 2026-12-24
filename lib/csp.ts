// Content-Security-Policy builder (2026-12-24 security re-audit, item 7).
//
// script-src no longer carries 'unsafe-inline': middleware mints a fresh
// nonce per request, Next stamps it on its own inline scripts, and only
// nonce-bearing inline scripts plus the two named external script hosts
// (Cloudflare Turnstile, and Pi SDK on the Pi copy) may run. That closes
// the classic injected-<script> path even if markup injection ever slips
// through somewhere.
//
// style-src keeps 'unsafe-inline' for now: the app uses React inline
// style attributes with runtime values (progress widths etc.), which a
// nonce cannot cover. Inline styles cannot execute code; the remaining
// risk is visual only. Removing it needs the inline styles moved to
// classes first — tracked as a follow-up, not silently claimed done.
//
// Pure function, covered by scripts/security-tests.mjs. Edge-safe.

export function buildContentSecurityPolicy(
  nonce: string,
  options: { pi?: boolean } = {}
): string {
  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    'https://challenges.cloudflare.com',
    ...(options.pi ? ['https://sdk.minepi.com'] : []),
  ].join(' ');

  const connectSrc = [
    "'self'",
    'https://*.supabase.co',
    'https://api.telegram.org',
    'https://www.youtube.com',
    'https://challenges.cloudflare.com',
    ...(options.pi
      ? ['https://api.minepi.com', 'https://*.minepi.com']
      : []),
  ].join(' ');

  // The Pi copy is loaded inside Pi Browser's own frame, so it must
  // allow Pi's frame ancestors; the main site forbids framing entirely.
  const frameAncestors = options.pi
    ? "'self' https://*.pinet.com https://*.minepi.com"
    : "'none'";

  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self' data:",
    `connect-src ${connectSrc}`,
    'frame-src https://challenges.cloudflare.com',
    `frame-ancestors ${frameAncestors}`,
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
  ].join('; ');
}
