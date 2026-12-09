import { inngest } from "@/inngest/client";
import { walkedOut } from "@/inngest/story";
import { isSessionId } from "@/lib/session";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dave mumbled on his way out." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "That was not an exit." }, { status: 400 });
  }

  const sessionId = (body as { sessionId?: unknown }).sessionId;
  if (!isSessionId(sessionId)) {
    return Response.json({ error: "Which sitting is he leaving?" }, { status: 400 });
  }

  try {
    await inngest.send(
      walkedOut.create({ sessionId }, { id: `walk-out-${sessionId}` }),
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to leave.";
    return Response.json({ ok: false, error: message }, { status: 502 });
  }

  return Response.json({ ok: true });
}
