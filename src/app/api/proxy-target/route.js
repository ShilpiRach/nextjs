export function GET(request) {
  const { searchParams } = request.nextUrl;
  return Response.json({
    route: "proxy-target",
    from: searchParams.get("from"),
    q: searchParams.get("q"),
  });
}
