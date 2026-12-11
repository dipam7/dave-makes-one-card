import { cardDeleted } from "@/inngest/card-shop/events";
import { inngest } from "@/inngest/client";
import { isSessionId } from "@/lib/session";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "That cancellation was not JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "That was not a cancellation." }, { status: 400 });
  }

  const cardId = (body as { cardId?: unknown }).cardId;
  const hoursWasted = (body as { hoursWasted?: unknown }).hoursWasted;
  const sentAt = (body as { sentAt?: unknown }).sentAt;

  if (!isSessionId(cardId)) {
    return Response.json({ error: "Which card is being deleted?" }, { status: 400 });
  }

  try {
    await inngest.send(
      cardDeleted.create(
        {
          cardId,
          ...(typeof hoursWasted === "number" ? { hoursWasted } : {}),
          ...(typeof sentAt === "number" ? { sentAt } : {}),
        },
        { id: `card-deleted-${cardId}` },
      ),
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete the card.";
    return Response.json({ ok: false, error: message }, { status: 502 });
  }

  return Response.json({ ok: true });
}
