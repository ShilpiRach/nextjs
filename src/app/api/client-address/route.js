export const dynamic = "force-dynamic";

// Reports only header presence so the fixture never records client addresses.
export async function GET(request) {
  const present = (name) => request.headers.has(name);
  return Response.json({
    xForwardedFor: present("x-forwarded-for"),
    xRealIp: present("x-real-ip"),
    forwarded: present("forwarded"),
    xEmbrClientIp: present("x-embr-client-ip"),
  });
}
