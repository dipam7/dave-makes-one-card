import { cardBurstRequested, cardRequestedBefore } from "@/inngest/card-shop/events";
import { inngest } from "@/inngest/client";
import { isSessionId } from "@/lib/session";

const NAMES = "Alex Bea Cal Dee Eli Fay Gus Hal Ivy Jo Kit Lou Max Nia Oz Pip Quin Rae Sol Tess".split(
  " ",
);

/** Distinct text per card, matching `days/06-one-user-per-lane/send.ts`. */
function greeting(cardId: string): string {
  return `Happy holidays, ${NAMES[Number(cardId.slice(1)) % NAMES.length]}!`;
}

function card(cardId: string, accountId: string, sessionId: string) {
  return {
    cardId,
    accountId,
    prompt: greeting(cardId),
    to: `${cardId}@example.com`,
    sessionId,
  };
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "That burst was not JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "That was not a burst." }, { status: 400 });
  }

  const sessionId = (body as { sessionId?: unknown }).sessionId;
  const lane = (body as { lane?: unknown }).lane;

  if (!isSessionId(sessionId)) {
    return Response.json({ error: "Which shop window is this?" }, { status: 400 });
  }

  if (lane !== "keyed" && lane !== "shared") {
    return Response.json({ error: "Pick a lane or the shared line." }, { status: 400 });
  }

  const event = lane === "shared" ? cardRequestedBefore : cardBurstRequested;
  const burst = Array.from({ length: 20 }, (_, index) =>
    event.create(card(`a${index + 1}`, "a", sessionId)),
  );

  try {
    await inngest.send(burst);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    await inngest.send(event.create(card("b1", "b", sessionId)));
  } catch (error) {
    const message = error instanceof Error ? error.message : "The shop did not take the pile.";
    return Response.json({ ok: false, error: message }, { status: 502 });
  }

  return Response.json({ ok: true, lane });
}
