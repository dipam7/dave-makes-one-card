import { cardReacted, cardToneRequested } from "@/inngest/card-shop/events";
import { simulateReaction } from "@/inngest/card-shop/fakes";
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
    return Response.json({ error: "That experiment was not JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "That was not an experiment." }, { status: 400 });
  }

  const sessionId = (body as { sessionId?: unknown }).sessionId;
  if (!isSessionId(sessionId)) {
    return Response.json({ error: "Which stack of cards is this?" }, { status: 400 });
  }

  const scenario = (body as { scenario?: unknown }).scenario;
  const reactions = (body as { reactions?: unknown }).reactions;
  const cardId = (body as { cardId?: unknown }).cardId;
  const loved = (body as { loved?: unknown }).loved;

  try {
    if (scenario === "experiment-40") {
      await inngest.send(
        Array.from({ length: 40 }, (_, index) => {
          const id = `c${index + 1}`;
          return cardToneRequested.create({
            cardId: id,
            prompt: greeting(id),
            to: `${id}@example.com`,
            sessionId,
          });
        }),
      );
      return Response.json({ ok: true, scenario });
    }

    if (typeof cardId === "string" && typeof loved === "boolean") {
      await inngest.send(
        cardReacted.create({
          cardId,
          loved,
          sessionId,
        }),
      );
      return Response.json({ ok: true, cardId, loved });
    }

    if (Array.isArray(reactions)) {
      const events = reactions.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const id = (item as { cardId?: unknown }).cardId;
        const variant = (item as { variant?: unknown }).variant;
        if (typeof id !== "string" || (variant !== "classic" && variant !== "warm")) return [];
        return [
          cardReacted.create({
            cardId: id,
            loved: simulateReaction(id, variant),
            sessionId,
          }),
        ];
      });
      if (events.length === 0) {
        return Response.json({ error: "No reactions to send." }, { status: 400 });
      }
      await inngest.send(events);
      return Response.json({ ok: true, reactions: events.length });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "The experiment did not start.";
    return Response.json({ ok: false, error: message }, { status: 502 });
  }

  return Response.json({ error: "Pick the experiment, or send a reaction." }, { status: 400 });
}
