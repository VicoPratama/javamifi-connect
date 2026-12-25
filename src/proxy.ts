import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/config/env";

/**
 * Refreshes Supabase session cookies and sends signed-out visitors away from /admin early.
 * This is a convenience only: the admin layout and every admin API re-check the role.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  let signedIn = request.cookies.has("jm_session");

  // Through the validated settings, not process.env: the build would settle this check with the values it saw.
  const url = env.NEXT_PUBLIC_SUPABASE_URL, key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (url && key) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (items) => {
          items.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          items.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });
    signedIn = Boolean((await supabase.auth.getUser()).data.user);
  }

  if (!signedIn && request.nextUrl.pathname.startsWith("/admin")) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = { matcher: ["/admin/:path*", "/account/:path*", "/login", "/api/admin/:path*"] };
