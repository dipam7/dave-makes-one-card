import { cardEdited, cardEditedBefore } from "@/inngest/card-shop/events";
import { inngest } from "@/inngest/client";
import { isSessionId } from "@/lib/session";

const MESSAGE = "Merry Christmas from all of us";
const GAP_MS = 300;

/** The prompt after each of 8 edits, growing toward the full message; the last is complete. */
const drafts = Array.from({ length: 8 }, (_, index) =>
  MESSAGE.slice(0, Math.ceil((MESSAGE.length * (index + 1)) / 8)),
);

async function typeDrafts(name: "edited" | "before", cardIds: string[], sessionId: string) {
  const event = name === "edited" ? cardEdited : cardEditedBefore;
  for (const prompt of drafts) {
    for (const cardId of cardIds) {
      await inngest.send(event.create({ cardId, prompt, sessionId }));
      await new Promise((resolve) => setTimeout(resolve, GAP_MS));
    }
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "That typing was not JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "That was not typing." }, { status: 400 });
  }

  const sessionId = (body as { sessionId?: unknown }).sessionId;
  if (!isSessionId(sessionId)) {
    return Response.json({ error: "Which draft is this?" }, { status: 400 });
  }

  const scenario = (body as { scenario?: unknown }).scenario;
  const cardId = (body as { cardId?: unknown }).cardId;
  const prompt = (body as { prompt?: unknown }).prompt;
  const quiet = (body as { quiet?: unknown }).quiet;

  try {
    if (scenario === "typing-burst") {
      await typeDrafts("edited", ["c1"], sessionId);
    } else if (scenario === "typing-burst-before") {
      await typeDrafts("before", ["c1"], sessionId);
    } else if (scenario === "two-cards") {
      await typeDrafts("edited", ["c1", "c2"], sessionId);
    } else if (typeof cardId === "string" && cardId.length > 0 && typeof prompt === "string") {
      const event = quiet === "0" ? cardEditedBefore : cardEdited;
      await inngest.send(event.create({ cardId, prompt, sessionId }));
    } else {
      return Response.json({ error: "Dave does not know which burst that was." }, { status: 400 });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "The keys would not leave his hand.";
    return Response.json({ ok: false, error: message }, { status: 502 });
  }

  return Response.json({ ok: true });
}
