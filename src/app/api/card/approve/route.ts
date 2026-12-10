import { cardApproved } from "@/inngest/card-shop/events";
import { inngest } from "@/inngest/client";
import { isSessionId } from "@/lib/session";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "That yes was not JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "That was not an approval." }, { status: 400 });
  }

  const cardId = (body as { cardId?: unknown }).cardId;

  if (!isSessionId(cardId)) {
    return Response.json({ error: "Which card is this yes for?" }, { status: 400 });
  }

  try {
    await inngest.send(
      cardApproved.create({ cardId }, { id: `card-approved-${cardId}` }),
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to send the approval.";
    return Response.json({ ok: false, error: message }, { status: 502 });
  }

  return Response.json({ ok: true });
}
