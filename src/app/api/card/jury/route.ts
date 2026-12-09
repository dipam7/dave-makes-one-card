import { inngest } from "@/inngest/client";
import { juryReturned } from "@/inngest/story";
import { isSessionId } from "@/lib/session";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "The jury mumbled." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "That was not a verdict." }, { status: 400 });
  }

  const sessionId = (body as { sessionId?: unknown }).sessionId;
  const verdict = (body as { verdict?: unknown }).verdict;

  if (!isSessionId(sessionId)) {
    return Response.json({ error: "Which trial is this?" }, { status: 400 });
  }

  if (verdict !== "dave-wins" && verdict !== "pen-co-wins") {
    return Response.json(
      { error: "The jury only has two opinions, and neither is that." },
      { status: 400 },
    );
  }

  try {
    await inngest.send(
      juryReturned.create({ sessionId, verdict }, { id: `jury-${sessionId}` }),
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to send the verdict.";
    return Response.json({ ok: false, error: message }, { status: 502 });
  }

  return Response.json({ ok: true });
}
