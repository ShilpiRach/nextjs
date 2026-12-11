import { headerOrigin } from "../origin";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const url = new URL(request.url);
  return Response.json({
    requestUrl: request.url,
    requestUrlOrigin: url.origin,
    headerOrigin: headerOrigin(request),
    host: request.headers.get("host"),
    forwardedHost: request.headers.get("x-forwarded-host"),
    forwardedProto: request.headers.get("x-forwarded-proto"),
  });
}