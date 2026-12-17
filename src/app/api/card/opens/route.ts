import { cardOpened, cardOpenedBefore } from "@/inngest/card-shop/events";
import { inngest } from "@/inngest/client";
import { isSessionId } from "@/lib/session";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Those opens were not JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "That was not a stack of opens." }, { status: 400 });
  }

  const sessionId = (body as { sessionId?: unknown }).sessionId;
  const scenario = (body as { scenario?: unknown }).scenario;

  if (!isSessionId(sessionId)) {
    return Response.json({ error: "Which card is being opened?" }, { status: 400 });
  }

  if (scenario !== "opens-120" && scenario !== "opens-120-before") {
    return Response.json({ error: "Pick whether the warehouse batches." }, { status: 400 });
  }

  const event = scenario === "opens-120" ? cardOpened : cardOpenedBefore;

  try {
    // 120 opens across 30 cards, 12 sends of 10, about 180ms apart. From send.ts.
    for (let send = 0; send < 12; send++) {
      const events = Array.from({ length: 10 }, (_, index) =>
        event.create({
          cardId: `c${((send * 10 + index) % 30) + 1}`,
          openedAt: new Date().toISOString(),
          sessionId,
        }),
      );
      await inngest.send(events);
      await new Promise((resolve) => setTimeout(resolve, 180));
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "The opens never reached the warehouse.";
    return Response.json({ ok: false, error: message }, { status: 502 });
  }

  return Response.json({ ok: true, scenario });
}
