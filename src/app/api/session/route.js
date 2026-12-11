export const dynamic = "force-dynamic";

export async function GET(request) {
  const url = new URL(request.url);
  return Response.json({
    session: request.cookies.get("builder-session")?.value ?? null,
    origin: url.origin,
    next: url.searchParams.get("next"),
  });
}
