// Startup environment check (2026-12-24 security re-audit, item 9).
//
// Before this, a missing Supabase setting silently fell back to a dummy
// local address (lib/supabase.ts) and the site looked "up" while every
// login failed. Now the server checks its configuration at boot
// (instrumentation.ts): missing core settings fail loudly with the exact
// variable names; missing optional settings log a clear warning naming
// the feature that stays off. Values are never printed — names only.
//
// Pure function, covered by scripts/security-tests.mjs.

/** Without these the site cannot work at all: boot must fail clearly. */
export const REQUIRED_ENV_VARS = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
] as const;

/** Features that degrade gracefully when unset — warn, do not crash. */
export const OPTIONAL_ENV_VARS: Record<string, string> = {
  GEMINI_API_KEY: 'AI summaries and library answers',
  TURNSTILE_SECRET_KEY: 'human check on login/signup',
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: 'human check widget',
  TELEGRAM_BOT_TOKEN: 'Telegram bot and admin alerts',
  TELEGRAM_BOT_USERNAME: 'Telegram link button',
  TELEGRAM_WEBHOOK_SECRET: 'Telegram webhook',
  NEXT_PUBLIC_TELEGRAM_BOT_USERNAME: 'Telegram link button label',
  YOUTUBE_API_KEY: 'YouTube metadata (oEmbed fallback remains)',
  PI_API_KEY: 'Pi payments (Pi copy only)',
};

export interface EnvCheckResult {
  missingRequired: string[];
  missingOptional: string[];
}

export function checkEnv(
  env: Record<string, string | undefined>
): EnvCheckResult {
  const missingRequired = REQUIRED_ENV_VARS.filter(
    (name) => !env[name]?.trim()
  );
  const missingOptional = Object.keys(OPTIONAL_ENV_VARS).filter(
    (name) => !env[name]?.trim()
  );
  return { missingRequired, missingOptional };
}
