import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = createClient(
  isSupabaseConfigured ? supabaseUrl! : 'http://127.0.0.1:54321',
  isSupabaseConfigured ? supabaseAnonKey! : 'missing-anon-key',
  {
    auth: {
      // Explicit session behaviour (2026-12-24 re-audit, item 2):
      // the session persists in browser storage and refreshes itself.
      // Moving it to a server HttpOnly cookie needs the @supabase/ssr
      // migration (server-side auth routes + moving direct browser
      // queries behind the API) — planned separately so login cannot
      // break; meanwhile the nonce CSP removes the inline-script XSS
      // path that could steal this token. The dummy address above is
      // only a dev fallback now: instrumentation.ts fails production
      // boot clearly when the real settings are missing.
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);