import { NextResponse } from "next/server";

export function proxy(request) {
  const { pathname } = request.nextUrl;

  if (pathname === "/go-absolute") {
    return NextResponse.redirect(new URL("/dynamic?from=proxy", request.url));
  }

  if (pathname === "/rewrite-me") {
    return NextResponse.rewrite(new URL("/api/request-info?rewritten=1", request.url));
  }

  const response = NextResponse.next();
  response.headers.set("x-builder-apps-proxy", "active");
  return response;
}

export const config = {
  matcher: ["/middleware-check", "/go-absolute", "/rewrite-me"],
};
