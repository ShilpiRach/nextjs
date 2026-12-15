import { setTimeout as delay } from "node:timers/promises";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

export const metadata = { title: "Streaming SSR" };

async function DelayedSection() {
  await delay(2000);
  return <p id="stream-ready">Delayed content has arrived.</p>;
}

export default async function StreamingPage() {
  await connection();

  return (
    <main>
      <p className="eyebrow">Suspense streaming test</p>
      <h1>Streaming server-rendered page</h1>
      <section aria-label="Delayed content" aria-live="polite">
        <Suspense fallback={<p id="stream-loading">Waiting for delayed content...</p>}>
          <DelayedSection />
        </Suspense>
      </section>
      <nav>
        <Link className="button" href="/">Return home</Link>
      </nav>
    </main>
  );
}
