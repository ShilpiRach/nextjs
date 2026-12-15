import { pathToFileURL } from "node:url";

export async function inspectStreaming(origin) {
  const start = performance.now();
  const response = await fetch(new URL("/streaming", origin), {
    headers: { accept: "text/html", "accept-encoding": "identity" },
    redirect: "manual",
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok || !response.headers.get("content-type")?.startsWith("text/html")) {
    await response.body?.cancel();
    throw new Error(`Expected streaming HTML, got HTTP ${response.status}`);
  }

  let html = "";
  let shell;
  let ready;
  let read = 0;
  const decoder = new TextDecoder();
  for await (const chunk of response.body) {
    read++;
    const ms = Math.round(performance.now() - start);
    html += decoder.decode(chunk, { stream: true });
    if (!shell && html.includes('id="stream-loading"')) shell = { read, ms };
    if (!ready && html.includes('id="stream-ready"')) ready = { read, ms };
  }
  if (!shell || !ready) throw new Error("Missing the Suspense fallback or delayed HTML");

  return { shell, ready, gapMs: ready.ms - shell.ms, streamed: shell.read < ready.read };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) throw new Error("Usage: node scripts/inspect-streaming.mjs <base-url>");
  const result = await inspectStreaming(process.argv[2]);
  console.log(JSON.stringify(result));
  if (!result.streamed) process.exitCode = 1;
}
