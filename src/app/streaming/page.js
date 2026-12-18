import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

export const metadata = {
  title: "Streaming SSR",
};

const DEFERRED_DELAY_MS = 2000;

async function loadDeferredData() {
  const startedAt = Date.now();
  await new Promise((resolve) => setTimeout(resolve, DEFERRED_DELAY_MS));
  return { elapsedMs: Date.now() - startedAt, resolvedAt: new Date().toISOString() };
}

async function DeferredSection() {
  await connection();
  const { elapsedMs, resolvedAt } = await loadDeferredData();

  return (
    <p className="result" data-streaming="resolved">
      Deferred section resolved after {elapsedMs} ms at {resolvedAt}.
    </p>
  );
}

export default function StreamingPage() {
  return (
    <main>
      <p className="eyebrow">Streaming SSR test</p>
      <h1>Streaming server-rendered page</h1>
      <p data-streaming="shell">
        This shell is flushed immediately. The section below is an async Server
        Component inside a Suspense boundary that resolves after about two
        seconds and streams into the same response.
      </p>
      <Suspense
        fallback={
          <p role="status" data-streaming="fallback">
            Loading deferred section...
          </p>
        }
      >
        <DeferredSection />
      </Suspense>
      <nav>
        <Link href="/">Return home</Link>
      </nav>
    </main>
  );
}
