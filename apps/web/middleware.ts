import { updateSession } from "./lib/supabase/middleware";
import { type NextRequest, NextResponse } from "next/server";

// Auth-only pages: redirect already-signed-in users away from these
const AUTH_PAGES = ["/login", "/signup", "/forgot-password", "/reset-password"];

export async function middleware(request: NextRequest) {
  const { supabaseResponse, user } = await updateSession(request);
  const pathname = request.nextUrl.pathname;

  const isAuthPage = AUTH_PAGES.some((p) => pathname.startsWith(p));

  // If already logged in and visiting a login/signup page → go to dashboard
  if (user && isAuthPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  // All other pages (dashboard, tracks, work, etc.) are open to everyone.
  // The UI shows "Sign In" / "Sign Up" buttons when the user is not logged in.
  return supabaseResponse;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
