import { cardPriorityRequested, cardPriorityRequestedBefore } from "@/inngest/card-shop/events";
import { inngest } from "@/inngest/client";
import { isSessionId } from "@/lib/session";

const NAMES = "Alex Bea Cal Dee Eli Fay Gus Hal Ivy Jo Kit Lou Max Nia Oz Pip Quin Rae Sol Tess".split(
  " ",
);

function greeting(cardId: string): string {
  return `Happy holidays, ${NAMES[Number(cardId.slice(1)) % NAMES.length]}!`;
}

function card(cardId: string, plan: "free" | "pro", sessionId: string) {
  return {
    cardId,
    plan,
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
    return Response.json({ error: "That queue was not JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "That was not a queue." }, { status: 400 });
  }

  const sessionId = (body as { sessionId?: unknown }).sessionId;
  const scenario = (body as { scenario?: unknown }).scenario;

  if (!isSessionId(sessionId)) {
    return Response.json({ error: "Which line is this?" }, { status: 400 });
  }

  if (scenario !== "pro-arrives-late" && scenario !== "pro-arrives-late-before") {
    return Response.json({ error: "Pick whether pro customers can cut." }, { status: 400 });
  }

  const event =
    scenario === "pro-arrives-late" ? cardPriorityRequested : cardPriorityRequestedBefore;
  const free = Array.from({ length: 20 }, (_, index) =>
    event.create(card(`f${index + 1}`, "free", sessionId)),
  );

  try {
    await inngest.send(free);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    await inngest.send([
      event.create(card("p1", "pro", sessionId)),
      event.create(card("p2", "pro", sessionId)),
    ]);
  } catch (error) {
    const message = error instanceof Error ? error.message : "The line would not form.";
    return Response.json({ ok: false, error: message }, { status: 502 });
  }

  return Response.json({ ok: true, scenario });
}
