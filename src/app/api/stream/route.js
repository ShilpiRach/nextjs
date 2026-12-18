const CHUNK_COUNT = 5;
const CHUNK_INTERVAL_MS = 500;

export async function GET(request) {
  const encoder = new TextEncoder();
  let timer;

  const stream = new ReadableStream({
    start(controller) {
      let sent = 0;
      const send = () => {
        sent += 1;
        controller.enqueue(encoder.encode(`chunk ${sent} of ${CHUNK_COUNT} at ${new Date().toISOString()}\n`));
        if (sent === CHUNK_COUNT) {
          controller.close();
        } else {
          timer = setTimeout(send, CHUNK_INTERVAL_MS);
        }
      };
      send();
      request.signal.addEventListener("abort", () => clearTimeout(timer));
    },
    cancel() {
      clearTimeout(timer);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
