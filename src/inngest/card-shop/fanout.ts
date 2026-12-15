import { cardBulkSend, cardBulkSendBefore, deliveryRequested } from "@/inngest/card-shop/events";
import { sendCard } from "@/inngest/card-shop/fakes";
import { inngest } from "@/inngest/client";

/**
 * Day 9, from `days/09-send-to-everyone`.
 * One event per friend. A failed delivery retries only that friend.
 */
export const sendToEveryone = inngest.createFunction(
  { id: "send-to-everyone", triggers: [cardBulkSend] },
  async ({ event, step }) => {
    // Fan out: one event per recipient
    const { cardId, recipients } = event.data;

    const deliveries = recipients.map((to) => deliveryRequested.create({ cardId, to }));

    await step.sendEvent("fan-out", deliveries);

    return { queued: event.data.recipients.length };
  },
);

// Each delivery is its own run with its own retries
export const deliverCard = inngest.createFunction(
  { id: "deliver-card", triggers: [deliveryRequested] },
  async ({ event, step }) => step.run("deliver", () => sendCard(event.data)),
);

// The loop-inside-a-step anti-pattern: one failure retries the whole step, so everyone
// delivered before it gets the card again.
export const sendToEveryoneBefore = inngest.createFunction(
  { id: "send-to-everyone-before", triggers: [cardBulkSendBefore] },
  async ({ event, step }) => {
    await step.run("deliver-all", async () => {
      for (const to of event.data.recipients) {
        await sendCard({ to, cardId: event.data.cardId });
      }
    });

    return { queued: event.data.recipients.length };
  },
);
