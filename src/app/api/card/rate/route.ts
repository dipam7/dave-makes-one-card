import { cardRateRequested, cardRateRequestedBefore } from "@/inngest/card-shop/events";
import { inngest } from "@/inngest/client";
import { isSessionId } from "@/lib/session";

const NAMES = "Alex Bea Cal Dee Eli Fay Gus Hal Ivy Jo Kit Lou Max Nia Oz Pip Quin Rae Sol Tess".split(
  " ",
);

function greeting(cardId: string): string {
  return `Happy holidays, ${NAMES[Number(cardId.slice(1)) % NAMES.length]}!`;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "That rush was not JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "That was not a rush." }, { status: 400 });
  }

  const sessionId = (body as { sessionId?: unknown }).sessionId;
  const mode = (body as { mode?: unknown }).mode;

  if (!isSessionId(sessionId)) {
    return Response.json({ error: "Which ink desk is this?" }, { status: 400 });
  }

  if (mode !== "throttled" && mode !== "open") {
    return Response.json({ error: "Say whether the desk is throttled." }, { status: 400 });
  }

  const event = mode === "throttled" ? cardRateRequested : cardRateRequestedBefore;
  const burst = Array.from({ length: 15 }, (_, index) => {
    const cardId = `c${index + 1}`;
    return event.create({
      cardId,
      prompt: greeting(cardId),
      to: `${cardId}@example.com`,
      sessionId,
    });
  });

  try {
    await inngest.send(burst);
  } catch (error) {
    const message = error instanceof Error ? error.message : "The ink desk did not take the pile.";
    return Response.json({ ok: false, error: message }, { status: 502 });
  }

  return Response.json({ ok: true, mode });
}
