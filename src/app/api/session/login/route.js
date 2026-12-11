import { NextResponse } from "next/server";
import { headerOrigin } from "../../origin";

export const dynamic = "force-dynamic";

// mode=request-url builds the redirect from request.url; the default uses forwarded headers.
export async function GET(request) {
  const url = new URL(request.url);
  const base = url.searchParams.get("mode") === "request-url" ? request.url : headerOrigin(request);
  const destination = new URL("/api/session", base);
  destination.searchParams.set("next", url.searchParams.get("next") ?? "/");

  const response = NextResponse.redirect(destination, 303);
  response.cookies.set("builder-session", crypto.randomUUID(), {
    httpOnly: true,
    sameSite: "lax",
    secure: new URL(base).protocol === "https:",
    path: "/",
  });
  return response;
}