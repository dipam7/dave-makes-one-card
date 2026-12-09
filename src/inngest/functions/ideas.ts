import { z } from "zod";
import { cardChannel, timelineEntry } from "@/inngest/channel";
import { inngest } from "@/inngest/client";
import { notifyDavesLawyer } from "@/inngest/lawyer";
import { ideaAdded, sideQuestMeters } from "@/inngest/story";

const ideaSchema = z.object({
  sessionId: z.string().min(1),
  idea: z.string().min(1),
  hoursWasted: z.number().nonnegative(),
  sentAt: z.number().positive(),
});

/**
 * PRIMITIVE 11 — Batching.
 *
 * Dave's "one more idea" events collect until there are 3, or until 4
 * seconds pass, whichever comes first. The run reports the batch size.
 * Keyed by session so two Daves do not share an idea tray.
 */
export const ideaBatch = inngest.createFunction(
  {
    id: "idea-batch",
    name: "Dave's ideas, in a stack",
    triggers: ideaAdded,
    batchEvents: {
      maxSize: 3,
      timeout: "4s",
      key: "event.data.sessionId",
    },
    retries: 1,
    onFailure: async ({ error, event, step }) => {
      await notifyDavesLawyer({ step, event, error });
    },
  },
  async ({ events, step }) => {
    const ideas = events.map((item) => ideaSchema.parse(item.data));
    const sessionId = ideas[0]?.sessionId;
    if (!sessionId) {
      return { size: 0 };
    }

    const channel = cardChannel({ sessionId });
    const listed = ideas.map((idea) => idea.idea).join("; ");
    const slug = (ideas[0]?.idea ?? "empty")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 24);

    await step.realtime.publish(
      `ideas-batch-${ideas.length}-${slug}`,
      channel.timeline,
      timelineEntry({
        id: `ideas-batch-${ideas.length}-${slug}`,
        emoji: "🗂️",
        title: `A batch of ${ideas.length} ideas lands.`,
        detail: `batchEvents held them until the tray filled or the timeout fired. In this stack: ${listed}`,
        primitive: "batch",
        meters: sideQuestMeters({
          hoursWasted: ideas[0]?.hoursWasted ?? 0,
          sentAt: Math.min(...ideas.map((idea) => idea.sentAt)),
        }),
        phase: "ideas",
        preserveCounters: true,
      }),
    );

    return { size: ideas.length };
  },
);
