// Startup environment check (2026-12-24 security re-audit, item 9).
// Runs once when the server boots: missing core settings fail loudly
// with the exact variable names instead of the site silently falling
// back to a dummy address; missing optional settings warn by name.
// Only variable NAMES are ever printed, never values.

import { checkEnv, OPTIONAL_ENV_VARS } from '@/lib/env-check';

export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  // The build itself imports server code without production secrets;
  // the check belongs to the running server, not the build.
  if (process.env.NEXT_PHASE === 'phase-production-build') return;

  const { missingRequired, missingOptional } = checkEnv(process.env);

  for (const name of missingOptional) {
    console.warn(
      JSON.stringify({
        type: 'env_warning',
        variable: name,
        feature_off: OPTIONAL_ENV_VARS[name],
      })
    );
  }

  if (missingRequired.length > 0) {
    const message =
      `LinkMind cannot start: missing required environment variables: ` +
      `${missingRequired.join(', ')}. Set them in Vercel project ` +
      `settings (Production) and redeploy.`;
    if (process.env.NODE_ENV === 'production') {
      throw new Error(message);
    }
    console.warn(JSON.stringify({ type: 'env_warning', message }));
  }
}
