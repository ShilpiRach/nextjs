import Link from "next/link";
import { unstable_cache } from "next/cache";
import { ON_DEMAND_TAG } from "../../revalidation";

export const metadata = {
  title: "On-demand revalidation",
};

// Cache indefinitely; only POST /api/revalidate?tag=isr-on-demand refreshes it.
export const revalidate = false;

const getSnapshot = unstable_cache(
  async () => ({ generatedAt: new Date().toISOString() }),
  ["isr-on-demand-snapshot"],
  { tags: [ON_DEMAND_TAG] },
);

export default async function OnDemandPage() {
  const { generatedAt } = await getSnapshot();

  return (
    <main>
      <p className="eyebrow">On-demand revalidation test</p>
      <h1>Tagged cache page</h1>
      <p>
        This page reads a timestamp from a cache entry tagged{" "}
        <code>{ON_DEMAND_TAG}</code>. It stays unchanged until a route handler
        calls <code>revalidateTag</code> for that tag:
      </p>
      <pre>
        <code>POST /api/revalidate?tag={ON_DEMAND_TAG}</code>
      </pre>
      <dl>
        <div>
          <dt>Generated at</dt>
          <dd data-generated-at={generatedAt}>{generatedAt}</dd>
        </div>
      </dl>
      <nav>
        <Link href="/isr">Open time-based ISR page</Link>
        <Link href="/">Return home</Link>
      </nav>
    </main>
  );
}
