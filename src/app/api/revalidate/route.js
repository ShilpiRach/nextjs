import { revalidateTag } from "next/cache";
import { REVALIDATABLE_TAGS } from "../../revalidation";

export async function POST(request) {
  const tag = request.nextUrl.searchParams.get("tag");

  if (!tag || !REVALIDATABLE_TAGS.has(tag)) {
    return Response.json(
      {
        revalidated: false,
        message: `Unknown tag. Allowed tags: ${[...REVALIDATABLE_TAGS].join(", ")}`,
      },
      { status: 400 },
    );
  }

  // Expire immediately so the next request regenerates instead of serving stale data.
  revalidateTag(tag, { expire: 0 });

  return Response.json({ revalidated: true, tag, now: new Date().toISOString() });
}
