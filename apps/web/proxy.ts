import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const isAuthPage =
    request.nextUrl.pathname === "/signup" || request.nextUrl.pathname === "/login";
  const hasAuthCookie = request.cookies
    .getAll()
    .some(({ name }) => name.startsWith("sb-") && name.includes("-auth-token"));

  if (!hasAuthCookie) {
    return isAuthPage
      ? NextResponse.next({ request })
      : NextResponse.redirect(new URL("/signup", request.url));
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && !isAuthPage) {
    return NextResponse.redirect(new URL("/signup", request.url));
  }

  if (user) {
    const { data: member, error } = await supabase
      .from("members")
      .select("id")
      .eq("id", user.id)
      .eq("status", "active")
      .maybeSingle();

    if (error) throw error;
    if (!member && !isAuthPage) {
      return NextResponse.redirect(new URL("/signup", request.url));
    }
    if (member && isAuthPage) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
