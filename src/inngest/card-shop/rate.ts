import type { GetStepTools } from "inngest";
import { cardChannel, timelineEntry } from "@/inngest/channel";
import { inngest } from "@/inngest/client";
import {
  cardRateRequested,
  cardRateRequestedBefore,
  invokedWithText,
  type RateCard,
} from "@/inngest/card-shop/events";
import { isSessionId } from "@/lib/session";
import { renderImage, sendCard, writeCard } from "@/inngest/card-shop/fakes";
import { renderCardImage } from "@/inngest/card-shop/functions";

/**
 * Day 7, from `days/07-respect-rate-limits`.
 *
 * `render-card-image` (in functions.ts) now has their throttle. This file is
 * the burst around it, plus the unthrottled before version.
 *
 * Their fixed function id is `create-card`, already used by Days 1–5, so the
 * throttled burst is `create-card-rate`. Their before id `create-card-before`
 * is Day 6's shared lane, so this one is `create-card-rate-before`.
 * `render-card-image-before` keeps their id.
 */
export const renderCardImageBefore = inngest.createFunction(
  { id: "render-card-image-before", retries: 10, triggers: [invokedWithText] },
  async ({ event, step }) => step.run("render", () => renderImage({ text: event.data.text })),
);

export const createCardRate = inngest.createFunction(
  { id: "create-card-rate", triggers: [cardRateRequested] },
  async ({ event, step }) => {
    const card = await step.run("write-text", () => writeCard(event.data));

    const image = await step.invoke("render-image", {
      function: renderCardImage,
      data: { text: card.text },
    });

    await step.run("deliver", () => sendCard(event.data));
    await publishDelivered(step, event.data, true);

    return { text: card.text, image: image.url };
  },
);

// No throttle: every render starts at once, and everything past the provider's limit gets a 429.
export const createCardRateBefore = inngest.createFunction(
  { id: "create-card-rate-before", triggers: [cardRateRequestedBefore] },
  async ({ event, step }) => {
    const card = await step.run("write-text", () => writeCard(event.data));

    const image = await step.invoke("render-image", {
      function: renderCardImageBefore,
      data: { text: card.text },
    });

    await step.run("deliver", () => sendCard(event.data));
    await publishDelivered(step, event.data, false);

    return { text: card.text, image: image.url };
  },
);

async function publishDelivered(
  step: GetStepTools<typeof inngest>,
  data: RateCard,
  throttled: boolean,
): Promise<void> {
  if (!data.sessionId || !isSessionId(data.sessionId)) return;
  await step.realtime.publish(
    `rate-deliver-${data.cardId}`,
    cardChannel({ sessionId: data.sessionId }).timeline,
    timelineEntry({
      id: `rate-deliver-${data.cardId}`,
      emoji: "📬",
      title: `${data.cardId} left the shop.`,
      detail: throttled
        ? "deliver ran after the picture. Throttle kept this render under five calls per ten seconds."
        : "deliver ran after the picture. This render had no throttle, so it started with the rush.",
      primitive: throttled ? "throttle" : "step.invoke",
      meters: { hoursWasted: 0, cardProgress: 0 },
      phase: "printing",
      preserveCounters: true,
    }),
  );
}
