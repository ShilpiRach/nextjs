export const dynamic = "force-dynamic";

function describe(request) {
  const url = new URL(request.url);
  return {
    path: url.pathname,
    query: Object.fromEntries(url.searchParams),
  };
}

export async function GET(request) {
  return Response.json({ method: "GET", ...describe(request) });
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body must be valid JSON." }, { status: 400 });
  }

  return Response.json({ method: "POST", ...describe(request), body });
}
