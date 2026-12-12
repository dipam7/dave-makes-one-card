import type { GetStepTools } from "inngest";
import { cardChannel, timelineEntry } from "@/inngest/channel";
import { inngest } from "@/inngest/client";
import { cardBurstRequested, cardRequestedBefore, type BurstCard } from "@/inngest/card-shop/events";
import { renderImage, sendCard, writeCard } from "@/inngest/card-shop/fakes";

/**
 * Day 6, from `days/06-one-user-per-lane`.
 *
 * Their fixed function id is `create-card`. This app's Days 1–5 function
 * already uses that id, so the keyed burst is `create-card-lane`. The
 * concurrency array, the step ids, and the shared-lane function
 * `create-card-before` are theirs.
 *
 * The extra pause inside `render-image` stands in for the course image fake,
 * which takes 1–3 seconds. Ours is ~200ms, which would empty the queue before
 * Grandma's card arrives. `IMAGE_RATE` is not applied; rate limits are Day 7.
 */
const RENDER_PAUSE_MS = 1000;

export const createCardLane = inngest.createFunction(
  {
    id: "create-card-lane",
    triggers: [cardBurstRequested],
    concurrency: [
      { limit: 5 },
      // Give each account its own lane
      { key: "event.data.accountId", limit: 2 },
    ],
  },
  async ({ event, step }) => {
    const card = await step.run("write-text", () => writeCard(event.data));

    const image = await step.run("render-image", async () => {
      const rendered = await renderImage({ text: card.text });
      await pause(RENDER_PAUSE_MS);
      return rendered;
    });

    await step.run("deliver", () => sendCard(event.data));
    await publishDelivery(step, event.data, "keyed");

    return { text: card.text, image: image.url };
  },
);

// One shared lane: a burst from one account fills every slot, first come, first served.
export const createCardBefore = inngest.createFunction(
  {
    id: "create-card-before",
    triggers: [cardRequestedBefore],
    concurrency: { limit: 5 },
  },
  async ({ event, step }) => {
    const card = await step.run("write-text", () => writeCard(event.data));

    const image = await step.run("render-image", async () => {
      const rendered = await renderImage({ text: card.text });
      await pause(RENDER_PAUSE_MS);
      return rendered;
    });

    await step.run("deliver", () => sendCard(event.data));
    await publishDelivery(step, event.data, "shared");

    return { text: card.text, image: image.url };
  },
);

async function publishDelivery(
  step: GetStepTools<typeof inngest>,
  data: BurstCard,
  lane: "keyed" | "shared",
): Promise<void> {
  if (!data.sessionId) return;
  const grandma = data.cardId === "b1";
  await step.realtime.publish(
    `lane-${data.cardId}`,
    cardChannel({ sessionId: data.sessionId }).timeline,
    timelineEntry({
      id: `lane-${data.cardId}`,
      emoji: grandma ? "👵" : "📬",
      title: grandma
        ? "Grandma's card b1 is mailed."
        : `The neighbor's card ${data.cardId} is mailed.`,
      detail: grandma
        ? lane === "keyed"
          ? "account b. Two slots per account, five in the shop. Grandma did not wait behind all 20."
          : "account b. One shared lane of 5. Grandma waited behind the neighbor's pile."
        : `account ${data.accountId}. ${lane === "keyed" ? "This account can hold 2 of the 5 slots." : "Shared lane: first come, first served."}`,
      primitive: "concurrency",
      meters: { hoursWasted: 0, cardProgress: 0 },
      phase: "queue",
      preserveCounters: true,
    }),
  );
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
