import { getClientSubscriptionToken } from "inngest/react";
import { cardChannel } from "@/inngest/channel";
import { inngest } from "@/inngest/client";
import { isSessionId } from "@/lib/session";

/**
 * Mints a realtime subscription token for one session channel.
 * The signing key stays on the server. The token only lets the browser
 * read this session's timeline topic.
 */
export async function GET(request: Request) {
  const sessionId = new URL(request.url).searchParams.get("sessionId");

  if (!isSessionId(sessionId)) {
    return Response.json({ error: "Missing session." }, { status: 400 });
  }

  const token = await getClientSubscriptionToken(inngest, {
    channel: cardChannel({ sessionId }),
    topics: ["timeline"],
  });

  return Response.json(token, {
    headers: { "Cache-Control": "no-store" },
  });
}
