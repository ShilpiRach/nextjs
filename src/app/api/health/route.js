export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ status: "unavailable" }, { status: 503 });
}
