import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { DEMO, demoToken } from "@/lib/demo";

const PUBLIC = ["/login", "/auth/callback"];

// Refreshes the Supabase session cookie and sends signed-out visitors to /login.
// Pages re-check identity server-side (lib/role.ts); this is the first gate, not the only one.
export async function proxy(req: NextRequest) {
  // Demo mode (DEMO_MODE=true): no Supabase sign-in; optional shared DEMO_PASSWORD gate. Never use for real data access.
  if (DEMO) {
    const token = await demoToken();
    const ok = !token || req.cookies.get("demo_auth")?.value === token;
    const onLogin = req.nextUrl.pathname === "/login";
    if (!ok && !onLogin) return NextResponse.redirect(new URL("/login", req.url));
    if (ok && onLogin) return NextResponse.redirect(new URL("/", req.url));
    return NextResponse.next();
  }
  let res = NextResponse.next({ request: req });
  const cacheHeaders: Record<string, string> = {}; // supplied on the first setAll only; re-applied whenever res is rebuilt
  const supabase = createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list, headers) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
        Object.assign(cacheHeaders, headers);
        Object.entries(cacheHeaders).forEach(([k, v]) => res.headers.set(k, v));
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user && !PUBLIC.includes(req.nextUrl.pathname)) {
    const redirect = NextResponse.redirect(new URL("/login", req.url));
    res.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    Object.entries(cacheHeaders).forEach(([k, v]) => redirect.headers.set(k, v));
    return redirect;
  }
  return res;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|logo.svg).*)"] };
