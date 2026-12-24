// Suspicious-activity log + admin alert (2026-12-24 security re-audit,
// item 1). Server-only (Node runtime routes): middleware uses the plain
// structured log in lib/security-log.ts instead.
//
// Every call writes one structured JSON line (no personal data). When
// the same event repeats — 5 times within 10 minutes — or a single
// high-severity event fires, the admin gets one Telegram message via
// the existing bot (same linked-chat lookup as the signup notifier),
// throttled to at most one alert per event type per 30 minutes so an
// attacker cannot turn the alert itself into spam. The message carries
// only the event name, route, count and time — never who triggered it.

import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { ADMIN_EMAIL, findAuthUserByEmail } from '@/lib/admin';
import { sendTelegramMessage } from '@/lib/telegram-send';
import {
  logSecurityEvent,
  type SecurityEvent,
} from '@/lib/security-log';

const WINDOW_MS = 10 * 60 * 1000;
const ALERT_THRESHOLD = 5;
const ALERT_THROTTLE_MS = 30 * 60 * 1000;

const eventTimes = new Map<string, number[]>();
const lastAlertAt = new Map<string, number>();

/** Count recent occurrences; returns the count inside the window. */
function recordOccurrence(event: string, now: number): number {
  const times = (eventTimes.get(event) ?? []).filter(
    (at) => now - at < WINDOW_MS
  );
  times.push(now);
  eventTimes.set(event, times);
  // Keep the map bounded under an event-name flood.
  if (eventTimes.size > 200) {
    for (const key of eventTimes.keys()) {
      if (key !== event) eventTimes.delete(key);
      if (eventTimes.size <= 200) break;
    }
  }
  return times.length;
}

async function sendAdminAlert(
  entry: SecurityEvent,
  count: number
): Promise<void> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!botToken) return;
  try {
    const admin = createSupabaseAdminClient();
    const adminUser = await findAuthUserByEmail(admin.auth.admin, ADMIN_EMAIL);
    if (!adminUser) return;
    const { data: tgLink } = await admin
      .from('telegram_links')
      .select('chat_id')
      .eq('user_id', adminUser.id)
      .maybeSingle();
    if (!tgLink) return;
    const when = new Date().toLocaleString('ar', {
      timeZone: 'Asia/Riyadh',
    });
    await sendTelegramMessage(
      tgLink.chat_id,
      `🛡️ تنبيه أمان LinkMind\n\nالحدث: ${entry.event}\nالمسار: ${entry.route}\nالتكرار خلال 10 دقائق: ${count}\n🕒 ${when}\n\nالسجل الكامل في Vercel Logs (ابحث عن security_event).`,
      botToken
    );
  } catch {
    // Alerting must never break the request that triggered it; the
    // structured log line above is already written either way.
  }
}

/**
 * Log a suspicious event and alert the admin when it matters.
 * Awaited by callers only on the (rare, throttled) alert path, so
 * normal requests pay nothing beyond the log line.
 */
export async function recordSecurityEvent(
  entry: SecurityEvent
): Promise<void> {
  logSecurityEvent(entry);
  const now = Date.now();
  const count = recordOccurrence(entry.event, now);
  const shouldAlert =
    entry.severity === 'high' || count >= ALERT_THRESHOLD;
  if (!shouldAlert) return;
  const last = lastAlertAt.get(entry.event) ?? 0;
  if (now - last < ALERT_THROTTLE_MS) return;
  lastAlertAt.set(entry.event, now);
  await sendAdminAlert(entry, count);
}
