import "server-only";
import { createClient } from "@supabase/supabase-js";

export const adaSupabase = () =>
  !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY);

/** Klien service role: melewati RLS, jadi hanya boleh dipakai di server. */
export function db() {
  if (!adaSupabase()) throw new Error("Supabase belum dikonfigurasi.");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
}
