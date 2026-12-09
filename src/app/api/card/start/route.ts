import { inngest } from "@/inngest/client";
import { daveStarted } from "@/inngest/story";
import { isSessionId } from "@/lib/session";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dave mumbled. Send JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "That was not a request." }, { status: 400 });
  }

  const sessionId = (body as { sessionId?: unknown }).sessionId;
  const sabotage = (body as { sabotage?: unknown }).sabotage === true;
  const grinch = (body as { grinch?: unknown }).grinch === true;

  if (!isSessionId(sessionId)) {
    return Response.json(
      { error: "Dave needs a session id before he can waste it." },
      { status: 400 },
    );
  }

  try {
    await inngest.send(
      daveStarted.create(
        {
          sessionId,
          ...(sabotage ? { sabotage: true } : {}),
          ...(grinch ? { grinch: true } : {}),
        },
        { id: `dave-starts-${sessionId}` },
      ),
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to send the event.";
    return Response.json({ ok: false, error: message }, { status: 502 });
  }

  return Response.json({ ok: true, sessionId });
}
