import { cleanupRequested } from "@/inngest/card-shop/events";
import { inngest } from "@/inngest/client";
import { isSessionId } from "@/lib/session";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "That cleanup was not JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "That was not a cleanup." }, { status: 400 });
  }

  const sessionId = (body as { sessionId?: unknown }).sessionId;
  const hoursWasted = (body as { hoursWasted?: unknown }).hoursWasted;
  const sentAt = (body as { sentAt?: unknown }).sentAt;

  if (!isSessionId(sessionId)) {
    return Response.json({ error: "Which drawer is this?" }, { status: 400 });
  }

  try {
    await inngest.send(
      cleanupRequested.create(
        {
          sessionId,
          ...(typeof hoursWasted === "number" ? { hoursWasted } : {}),
          ...(typeof sentAt === "number" ? { sentAt } : {}),
        },
        { id: `cleanup-${sessionId}-${typeof sentAt === "number" ? sentAt : "now"}` },
      ),
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to clean the drawer.";
    return Response.json({ ok: false, error: message }, { status: 502 });
  }

  return Response.json({ ok: true });
}
