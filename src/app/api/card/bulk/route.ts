import { cardBulkSend, cardBulkSendBefore } from "@/inngest/card-shop/events";
import { inngest } from "@/inngest/client";
import { isSessionId } from "@/lib/session";

const recipients = Array.from({ length: 50 }, (_, index) => `friend${index + 1}@example.com`);

// Delivery #25 fails once. retryInMs makes the retry come about 1 s later.
const flakyMail = { mail: { afterCalls: 24, failTimes: 1, retryInMs: 1000 } };

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "That list was not JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "That was not a list." }, { status: 400 });
  }

  const sessionId = (body as { sessionId?: unknown }).sessionId;
  const scenario = (body as { scenario?: unknown }).scenario;

  if (!isSessionId(sessionId)) {
    return Response.json({ error: "Which card is going out?" }, { status: 400 });
  }

  if (scenario !== "bulk-50" && scenario !== "bulk-50-before") {
    return Response.json({ error: "Pick fan-out or the one big loop." }, { status: 400 });
  }

  const event = scenario === "bulk-50" ? cardBulkSend : cardBulkSendBefore;

  try {
    await inngest.send(
      event.create({
        cardId: sessionId,
        recipients,
        chaos: flakyMail,
      }),
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "The list would not leave his hand.";
    return Response.json({ ok: false, error: message }, { status: 502 });
  }

  return Response.json({ ok: true, scenario });
}
