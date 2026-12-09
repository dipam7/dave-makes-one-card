import { cardChannel, timelineEntry } from "@/inngest/channel";
import { inngest } from "@/inngest/client";
import { notifyDavesLawyer } from "@/inngest/lawyer";
import { draftQueued, sideQuestMeters, sleepMs } from "@/inngest/story";

/**
 * PRIMITIVE 10 — Priority.
 *
 * One run at a time per session, ordered by priority.run. The expression
 * reads event.data.rank, from -600 to 600. Grandma's request is 600.
 * Dave's 40th draft is negative. She should start before that draft even
 * though he filed his first.
 */
export const draftQueue = inngest.createFunction(
  {
    id: "draft-queue",
    name: "The draft queue",
    triggers: draftQueued,
    concurrency: {
      limit: 1,
      key: "event.data.sessionId",
    },
    priority: {
      run: "event.data.rank",
    },
    retries: 1,
    onFailure: async ({ error, event, step }) => {
      await notifyDavesLawyer({ step, event, error });
    },
  },
  async ({ event, step }) => {
    const { sessionId, label, rank } = event.data;
    const channel = cardChannel({ sessionId });
    const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    await step.realtime.publish(
      `queue-${slug}-starts`,
      channel.timeline,
      timelineEntry({
        id: `queue-${slug}-starts`,
        emoji: rank >= 100 ? "👵" : "📄",
        title: `${label} starts.`,
        detail: `priority.run put this at rank ${rank}. Higher ranks jump the queue. Dave filed a lot of these. Grandma did not.`,
        primitive: "priority",
        meters: sideQuestMeters(event.data),
        phase: "queue",
        preserveCounters: true,
      }),
    );

    await step.sleep(`queue-${slug}`, sleepMs(1));

    await step.realtime.publish(
      `queue-${slug}-done`,
      channel.timeline,
      timelineEntry({
        id: `queue-${slug}-done`,
        emoji: "✅",
        title: `${label} is dealt with.`,
        detail: `Rank ${rank} has left the queue. The next rank may approach the desk.`,
        primitive: "priority",
        meters: sideQuestMeters(event.data),
        hoursDelta: 1,
        phase: "queue",
        preserveCounters: true,
      }),
    );

    return { label, rank };
  },
);
