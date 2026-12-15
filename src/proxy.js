import { NextResponse } from "next/server";

export function proxy(request) {
  const { pathname } = request.nextUrl;
  if (pathname === "/go-absolute") {
    return NextResponse.redirect(new URL("/dynamic?from=proxy", request.url));
  }
  if (pathname === "/rewrite-me") {
    const target = request.nextUrl.clone();
    target.pathname = "/api/proxy-target";
    target.searchParams.set("from", "proxy");
    return NextResponse.rewrite(target);
  }

  const response = NextResponse.next();
  response.headers.set("x-builder-apps-proxy", "active");
  return response;
}

export const config = {
  matcher: ["/middleware-check", "/go-absolute", "/rewrite-me"],
};
