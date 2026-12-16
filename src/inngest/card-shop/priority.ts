import type { GetStepTools } from "inngest";
import { cardChannel, timelineEntry } from "@/inngest/channel";
import { inngest } from "@/inngest/client";
import {
  cardPriorityRequested,
  cardPriorityRequestedBefore,
  type PriorityCard,
} from "@/inngest/card-shop/events";
import { renderImage, sendCard, writeCard } from "@/inngest/card-shop/fakes";
import { isSessionId } from "@/lib/session";

/**
 * Day 10, from `days/10-paid-users-first`.
 *
 * Their ids are `create-card` and `create-card-before`. Those are already
 * Days 1–5 and Day 6, so these are `create-card-priority` and
 * `create-card-priority-before`. The concurrency limit, the priority
 * expression, and the step names are theirs.
 *
 * The pause inside `render-image` stands in for the course image fake
 * (1–3s) so the free-tier queue is still full when the pro cards arrive.
 * This function does not call the Day 7 image bucket (`IMAGE_RATE` off).
 */
const RENDER_PAUSE_MS = 1500;

export const createCardPriority = inngest.createFunction(
  {
    id: "create-card-priority",
    triggers: [cardPriorityRequested],
    concurrency: { limit: 2 },
    // Pro cards jump up to 2 minutes ahead in the queue
    priority: { run: "event.data.plan == 'pro' ? 120 : 0" },
  },
  async ({ event, step }) => {
    const card = await step.run("write-text", () => writeCard(event.data));

    const image = await step.run("render-image", async () => {
      const rendered = await renderImage({ text: card.text });
      await pause(RENDER_PAUSE_MS);
      return rendered;
    });

    await step.run("deliver", () => sendCard(event.data));
    await publishDelivery(step, event.data, true);

    return { text: card.text, image: image.url };
  },
);

// No priority: the queue is first come, first served, whatever the customer pays.
export const createCardPriorityBefore = inngest.createFunction(
  {
    id: "create-card-priority-before",
    triggers: [cardPriorityRequestedBefore],
    concurrency: { limit: 2 },
  },
  async ({ event, step }) => {
    const card = await step.run("write-text", () => writeCard(event.data));

    const image = await step.run("render-image", async () => {
      const rendered = await renderImage({ text: card.text });
      await pause(RENDER_PAUSE_MS);
      return rendered;
    });

    await step.run("deliver", () => sendCard(event.data));
    await publishDelivery(step, event.data, false);

    return { text: card.text, image: image.url };
  },
);

async function publishDelivery(
  step: GetStepTools<typeof inngest>,
  data: PriorityCard,
  paidFirst: boolean,
): Promise<void> {
  if (!data.sessionId || !isSessionId(data.sessionId)) return;
  const pro = data.plan === "pro";
  await step.realtime.publish(
    `line-${data.cardId}`,
    cardChannel({ sessionId: data.sessionId }).timeline,
    timelineEntry({
      id: `line-${data.cardId}`,
      emoji: pro ? "💳" : "🆓",
      title: pro ? `${data.cardId} paid and cut the line.` : `${data.cardId} waited on the free tier.`,
      detail: paidFirst
        ? `${data.cardId} is ${data.plan}. Priority treats a pro card as if it arrived 120 seconds earlier.`
        : `${data.cardId} is ${data.plan}. No priority, so the line is first come, first served.`,
      primitive: paidFirst ? "priority" : "step.run",
      meters: { hoursWasted: 0, cardProgress: 0 },
      phase: "queue",
      preserveCounters: true,
    }),
  );
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
