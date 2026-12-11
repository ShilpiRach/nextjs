export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ status: "teapot" }, { status: 418 });
}
