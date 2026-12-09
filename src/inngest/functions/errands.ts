import { cardChannel, timelineEntry } from "@/inngest/channel";
import { inngest } from "@/inngest/client";
import { notifyDavesLawyer } from "@/inngest/lawyer";
import { errandRequested, sideQuestMeters, sleepMs } from "@/inngest/story";

/**
 * PRIMITIVE 8 — Concurrency key.
 *
 * limit 1, keyed by the store. Quill & Panic can host one Dave errand at
 * a time, so stamps, glitter, and an envelope queue behind each other.
 * Bun & Alibi is a different key, so the bun does not wait for the glitter.
 */
export const storeErrand = inngest.createFunction(
  {
    id: "store-errand",
    name: "Dave runs an errand",
    triggers: errandRequested,
    concurrency: {
      limit: 1,
      key: "event.data.store",
    },
    retries: 1,
    onFailure: async ({ error, event, step }) => {
      await notifyDavesLawyer({ step, event, error });
    },
  },
  async ({ event, step }) => {
    const { sessionId, store, item, emoji } = event.data;
    const channel = cardChannel({ sessionId });
    const slug = `${store}-${item}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    await step.realtime.publish(
      `errand-${slug}-starts`,
      channel.timeline,
      timelineEntry({
        id: `errand-${slug}-starts`,
        emoji,
        title: `${store}: Dave goes in for ${item}.`,
        detail:
          "concurrency allows one Dave per store. If another errand is already in this shop, this one waited at the door.",
        primitive: "concurrency",
        meters: sideQuestMeters(event.data),
        phase: "errand",
        preserveCounters: true,
      }),
    );

    await step.sleep(`shop-${slug}`, sleepMs(1));

    await step.realtime.publish(
      `errand-${slug}-done`,
      channel.timeline,
      timelineEntry({
        id: `errand-${slug}-done`,
        emoji: "🛍️",
        title: `Dave leaves ${store} with ${item}.`,
        detail: "The door is free. The next Dave, who is also Dave, may enter.",
        primitive: "concurrency",
        meters: sideQuestMeters(event.data),
        hoursDelta: 1,
        phase: "errand",
        preserveCounters: true,
      }),
    );

    return { store, item };
  },
);
