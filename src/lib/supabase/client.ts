import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database";

export function getBrowserClient() {
  // Next.js must statically see NEXT_PUBLIC_* references to inline them into
  // the browser bundle. Dynamic process.env[name] access leaves them undefined.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl) {
    throw new Error("Missing required Supabase environment variable: NEXT_PUBLIC_SUPABASE_URL");
  }
  if (!supabasePublishableKey) {
    throw new Error("Missing required Supabase environment variable: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  }

  return createBrowserClient<Database>(supabaseUrl, supabasePublishableKey);
}

/** Geriye uyumluluk: istemci yalnızca ilk gerçek erişimde oluşturulur. */
export const supabase = new Proxy({} as ReturnType<typeof getBrowserClient>, {
  get(_target, property) {
    return getBrowserClient()[property as keyof ReturnType<typeof getBrowserClient>];
  },
});
