import { cardChannel, timelineEntry } from "@/inngest/channel";
import { inngest } from "@/inngest/client";
import { notifyDavesLawyer } from "@/inngest/lawyer";
import { reprintRequested, sideQuestMeters, sleepMs } from "@/inngest/story";

/**
 * PRIMITIVE 6 — Throttle.
 *
 * One reprint every ten seconds, which is a few jobs a minute. Anything
 * beyond that waits in line instead of being dropped. The key is the
 * session, so one Dave's spam does not clog another Dave's shop.
 */
export const printShop = inngest.createFunction(
  {
    id: "print-shop",
    name: "The print shop takes Dave's reprints",
    triggers: reprintRequested,
    throttle: {
      limit: 1,
      period: "10s",
      key: "event.data.sessionId",
    },
    retries: 1,
    onFailure: async ({ error, event, step }) => {
      await notifyDavesLawyer({ step, event, error });
    },
  },
  async ({ event, step }) => {
    const { sessionId, copy, total } = event.data;
    const channel = cardChannel({ sessionId });

    await step.realtime.publish(
      `reprint-${copy}-starts`,
      channel.timeline,
      timelineEntry({
        id: `reprint-${copy}-starts`,
        emoji: "🖨️",
        title: `Reprint ${copy} of ${total} reaches the printer.`,
        detail:
          "throttle let this one through. The others, if any, are still standing in a polite line, not making eye contact.",
        primitive: "throttle",
        meters: sideQuestMeters(event.data),
        phase: "printing",
        preserveCounters: true,
      }),
    );

    await step.sleep(`print-copy-${copy}`, sleepMs(1));

    await step.realtime.publish(
      `reprint-${copy}-done`,
      channel.timeline,
      timelineEntry({
        id: `reprint-${copy}-done`,
        emoji: "📸",
        title: `Reprint ${copy} comes out worse than the last one.`,
        detail:
          "The clerk slides it across the counter and says thank you, which is not a comment on the photo.",
        primitive: "throttle",
        meters: sideQuestMeters(event.data),
        hoursDelta: 1,
        phase: "printing",
        preserveCounters: true,
      }),
    );

    return { copy };
  },
);
