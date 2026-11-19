import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

// Everything is private except the login page, login/logout endpoints.
const PUBLIC_API = new Set(["/api/auth/login", "/api/auth/logout"]);
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function verify(token) {
  if (!token || !process.env.JWT_SECRET) return null;
  try {
    // Pin the algorithm so a forged "alg: none" / switched-alg token is rejected
    return jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return null;
  }
}

export default function proxy(request) {
  const { pathname } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");

  if (isApi && PUBLIC_API.has(pathname)) return NextResponse.next();

  const bearer = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  const cookieToken = request.cookies.get("token")?.value;
  const payload = verify(bearer || cookieToken);

  if (!payload) {
    if (isApi) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const res = NextResponse.redirect(new URL("/", request.url));
    if (cookieToken) res.cookies.delete("token"); // clear invalid / expired token
    return res;
  }

  // CSRF: browser requests that rely on the cookie must come from our own site.
  // (Bearer-token requests from the mobile app are not affected by CSRF.)
  if (isApi && !bearer && !SAFE_METHODS.has(request.method)) {
    const origin = request.headers.get("origin");
    if (!origin || new URL(origin).host !== request.headers.get("host")) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/api/:path*"],
};
