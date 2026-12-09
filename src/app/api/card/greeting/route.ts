import { inngest } from "@/inngest/client";
import { greetingRewritten } from "@/inngest/story";
import { isGreetingDraft } from "@/lib/greeting-drafts";
import { isSessionId } from "@/lib/session";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "The sentence fell apart." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "That was not a draft." }, { status: 400 });
  }

  const sessionId = (body as { sessionId?: unknown }).sessionId;
  const draft = (body as { draft?: unknown }).draft;
  const hoursWasted = (body as { hoursWasted?: unknown }).hoursWasted;
  const sentAt = (body as { sentAt?: unknown }).sentAt;

  if (!isSessionId(sessionId)) {
    return Response.json({ error: "Which card is he rewriting?" }, { status: 400 });
  }

  if (!isGreetingDraft(draft)) {
    return Response.json(
      { error: "Dave only has three sentences, and that is not one of them." },
      { status: 400 },
    );
  }

  if (typeof hoursWasted !== "number" || !Number.isFinite(hoursWasted) || hoursWasted < 0) {
    return Response.json({ error: "The draft forgot what time it is." }, { status: 400 });
  }

  if (typeof sentAt !== "number" || !Number.isFinite(sentAt) || sentAt <= 0) {
    return Response.json({ error: "The draft forgot when it was written." }, { status: 400 });
  }

  try {
    await inngest.send(
      greetingRewritten.create({ sessionId, draft, hoursWasted, sentAt }),
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to rewrite.";
    return Response.json({ ok: false, error: message }, { status: 502 });
  }

  return Response.json({ ok: true });
}
