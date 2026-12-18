import Link from "next/link";

export const metadata = {
  title: "Time-based ISR",
};

// Regenerate in the background at most once every 10 seconds.
export const revalidate = 10;

export default function IsrPage() {
  const generatedAt = new Date().toISOString();

  return (
    <main>
      <p className="eyebrow">Incremental Static Regeneration test</p>
      <h1>Time-based ISR page</h1>
      <p>
        This page is cached and served unchanged for 10 seconds. The first
        request after that window still receives the cached page and triggers a
        background regeneration; a later request receives the new timestamp.
      </p>
      <dl>
        <div>
          <dt>Generated at</dt>
          <dd data-generated-at={generatedAt}>{generatedAt}</dd>
        </div>
      </dl>
      <nav>
        <Link href="/isr/on-demand">Open on-demand revalidation page</Link>
        <Link href="/">Return home</Link>
      </nav>
    </main>
  );
}
