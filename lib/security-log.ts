// Structured security-event log (2026-12-24 security re-audit, item 1).
//
// One JSON line per suspicious event so Vercel logs can be searched and
// filtered by event name, instead of scattered free-text console lines.
// Deliberately carries NO personal data: no email, no user id, no IP,
// no token, no message content — only what happened, where, and when.
// (Vercel's own request log already holds the network metadata if an
// incident ever needs correlating.)
//
// Edge-safe on purpose: middleware imports this file, so no Node APIs.

export type SecuritySeverity = 'info' | 'warn' | 'high';

export interface SecurityEvent {
  /** Stable machine name, e.g. 'auth_failed', 'origin_blocked'. */
  event: string;
  /** Route path only, e.g. '/api/analyze'. Never a query string. */
  route: string;
  severity: SecuritySeverity;
  /** Optional non-personal detail: a status code or a fixed reason word. */
  detail?: string;
}

const SAFE_DETAIL = /^[a-z0-9_:\-]{1,64}$/i;

export function formatSecurityEvent(
  entry: SecurityEvent,
  now: Date = new Date()
): string {
  const safe: Record<string, string> = {
    type: 'security_event',
    ts: now.toISOString(),
    event: entry.event,
    route: entry.route.split('?')[0].slice(0, 128),
    severity: entry.severity,
  };
  // Only allow short machine words as detail, so a caller can never
  // accidentally log an email, a token or user content through here.
  if (entry.detail && SAFE_DETAIL.test(entry.detail)) {
    safe.detail = entry.detail;
  }
  return JSON.stringify(safe);
}

export function logSecurityEvent(entry: SecurityEvent): void {
  const line = formatSecurityEvent(entry);
  if (entry.severity === 'high') console.error(line);
  else console.warn(line);
}
