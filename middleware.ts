// middleware.ts

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;

  // Bu path'lere karışma (login, auth, next statik)
  if (
    path.startsWith("/api/auth") ||
    path.startsWith("/_next") ||
    path === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  // JWT token (NextAuth)
  const token: any = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
  });

  // Token yoksa → login'e
  if (!token && path !== "/login") {
    const url = new URL("/login", req.url);
    url.searchParams.set("callbackUrl", path);
    return NextResponse.redirect(url);
  }

  // Login sayfasında isek ve token VARSA → direkt /modules'a at
  if (path === "/login" && token) {
    return NextResponse.redirect(new URL("/modules", req.url));
  }

  // Token yok ama login'e gidiyorsa → izin ver
  if (!token && path === "/login") {
    return NextResponse.next();
  }

  const role = token?.role as "Admin" | "Pharmacy" | "Sales" | undefined;

  // Admin → her yere girebilir
  if (role === "Admin") {
    return NextResponse.next();
  }

  // Eczane → sadece /pharmacy ve /modules
  if (role === "Pharmacy") {
    // /sales veya /admin'e gitmeye kalkarsa → /pharmacy
    if (path.startsWith("/sales") || path.startsWith("/admin")) {
      return NextResponse.redirect(new URL("/pharmacy", req.url));
    }
    // Diğer path’ler:
    return NextResponse.next();
  }

  // Satış → sadece /sales ve /modules
  if (role === "Sales") {
    // /pharmacy veya /admin'e gitmeye kalkarsa → /sales
    if (path.startsWith("/pharmacy") || path.startsWith("/admin")) {
      return NextResponse.redirect(new URL("/sales", req.url));
    }
    return NextResponse.next();
  }

  // Rol tanımsız bir saçmalık ise → login'e
  const url = new URL("/login", req.url);
  url.searchParams.set("callbackUrl", path);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/pharmacy/:path*",
    "/sales/:path*",
    "/modules",
    "/login",
  ],
};
