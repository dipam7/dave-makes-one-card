import { cardChannel, timelineEntry } from "@/inngest/channel";
import { inngest } from "@/inngest/client";
import { notifyDavesLawyer } from "@/inngest/lawyer";
import { greetingCommitted, greetingRewritten, sideQuestMeters } from "@/inngest/story";

/**
 * PRIMITIVE 7 — Debounce.
 *
 * Every click of "Rewrite greeting" sends card/greeting.rewritten. This
 * function waits four quiet seconds, and if Dave clicks again the clock
 * resets and the earlier draft is thrown out. Only the last draft is
 * committed. The timeout stops him from postponing the sentence forever.
 */
export const commitGreeting = inngest.createFunction(
  {
    id: "commit-greeting",
    name: "Dave commits the last greeting",
    triggers: greetingRewritten,
    debounce: {
      period: "4s",
      timeout: "15s",
      key: "event.data.sessionId",
    },
    retries: 1,
    onFailure: async ({ error, event, step }) => {
      await notifyDavesLawyer({ step, event, error });
    },
  },
  async ({ event, step }) => {
    const { sessionId, draft } = event.data;
    const channel = cardChannel({ sessionId });

    await step.realtime.publish(
      "greeting-committed",
      channel.timeline,
      timelineEntry({
        id: "greeting-committed",
        emoji: "📝",
        title: "The last draft wins.",
        detail: `debounce kept only the latest rewrite. The card will say: “${draft}” The earlier drafts are in a drawer, spiritually.`,
        primitive: "debounce",
        meters: sideQuestMeters(event.data),
        phase: "rewriting",
        preserveCounters: true,
        cardLine: draft,
      }),
    );

    await step.sendEvent(
      "tell-the-card",
      greetingCommitted.create(
        { sessionId, draft },
        { id: `greeting-committed-${sessionId}` },
      ),
    );

    return { draft };
  },
);
