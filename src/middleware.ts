import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtected =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/vendeur") ||
    pathname.startsWith("/acheteur");

  if (isProtected) {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (!token) {
      const loginUrl = new URL("/connexion", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const session = await verifySessionToken(token);
    if (!session) {
      const loginUrl = new URL("/connexion", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      const response = NextResponse.redirect(loginUrl);
      response.cookies.delete(SESSION_COOKIE_NAME);
      return response;
    }

    // Isolation stricte des rôles par espace
    if (pathname.startsWith("/vendeur") && session.role !== "VENDEUR" && session.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/marketplace", request.url));
    }

    if (
      pathname.startsWith("/dashboard") &&
      (session.role === "VENDEUR" || session.role === "ACHETEUR")
    ) {
      const target = session.role === "VENDEUR" ? "/vendeur" : "/acheteur";
      return NextResponse.redirect(new URL(target, request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/vendeur/:path*", "/acheteur/:path*"],
};
