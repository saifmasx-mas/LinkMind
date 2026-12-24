// Browser-side Supabase configuration flag only (2026-12-24).
//
// There is deliberately NO browser Supabase client any more: the
// session moved to server-set HttpOnly cookies (lib/session-cookie.ts,
// app/api/auth/*) and every data read/write goes through our API
// routes, so page JavaScript never holds a session token and never
// queries the database directly. The login/signup pages still use
// this flag to show the «not configured» warning in local dev.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
