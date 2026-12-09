import { cardChannel, timelineEntry } from "@/inngest/channel";
import { inngest } from "@/inngest/client";
import { PORTRAIT_HOURS, portraitTrigger, sleepMs } from "@/inngest/story";

/**
 * PRIMITIVE 5 — Sleep + cancelOn.
 *
 * Dave sits for five Dave-hours (ten real seconds). cancelOn listens for
 * portrait/dave.walked-out on this session. Cancelling this function does
 * not cancel the card: the parent invoked it, and a cancel just ends the
 * sitting. The unfinished painting is recorded by the parent.
 */
export const oilPortrait = inngest.createFunction(
  {
    id: "oil-portrait",
    name: "Dave sits for an oil portrait",
    triggers: portraitTrigger,
    retries: 0,
    cancelOn: [
      {
        event: "portrait/dave.walked-out",
        if: "async.data.sessionId == event.data.sessionId",
      },
    ],
  },
  async ({ event, step }) => {
    const { sessionId, hoursWasted, cardProgress } = event.data;
    const channel = cardChannel({ sessionId });

    await step.realtime.publish(
      "portrait-sitting",
      channel.timeline,
      timelineEntry({
        id: "portrait-sitting",
        emoji: "🖼️",
        title: "Dave sits for the oil painter.",
        detail: `step.sleep holds him for ${PORTRAIT_HOURS} Dave-hours. cancelOn is listening for portrait/dave.walked-out. The painter has already sighed, twice.`,
        primitive: "cancelOn",
        meters: { hoursWasted, cardProgress },
        phase: "sitting",
        awaitingWalkout: true,
        preserveCounters: true,
      }),
    );

    await step.sleep("five-dave-hours-of-sitting", sleepMs(PORTRAIT_HOURS));

    return { finished: true as const };
  },
);
