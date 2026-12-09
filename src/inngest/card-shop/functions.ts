import { NonRetriableError } from "inngest";
import { inngest } from "@/inngest/client";
import { cardRequested, invokedWithText } from "@/inngest/card-shop/events";
import { checkPrompt, notifySender, renderImage, sendCard, writeCard } from "@/inngest/card-shop/fakes";

/**
 * Days 1–3 of inngest/12-days-of-workflows, layered.
 *
 * Day 1 (`days/01-survive-failure/src/functions.ts`): one step per provider,
 * so a flaky image does not re-bill `write-text`.
 * Day 2 (`days/02-fail-fast/src/functions.ts`): `moderate` throws
 * `NonRetriableError`, and `onFailure` runs `notify-sender` once.
 * Day 3 (`days/03-split-the-work/src/functions.ts`): `render-card-image`
 * has `retries: 10` and is invoked as `render-image`, so the flaky renderer
 * does not spend the parent's retry budget.
 *
 * Step ids, the invoke id, the event name, and the error string match the
 * course. The timeline rows are published from the fakes.
 */
export const renderCardImage = inngest.createFunction(
  {
    id: "render-card-image",
    retries: 10,
    triggers: [invokedWithText],
  },
  async ({ event, step }) =>
    step.run("render", () => renderImage({ text: event.data.text })),
);

export const createCard = inngest.createFunction(
  {
    id: "create-card",
    triggers: [cardRequested],
    onFailure: async ({ event, error, step }) => {
      const card = event.data.event?.data;
      if (!card?.cardId) return;
      await step.run("notify-sender", () =>
        notifySender(card.cardId, error.message, {
          hoursWasted: card.hoursWasted,
          sentAt: card.sentAt,
        }),
      );
    },
  },
  async ({ event, step }) => {
    await step.run("moderate", () => {
      const verdict = checkPrompt(event.data.prompt);
      if (!verdict.ok) throw new NonRetriableError(`Rejected: ${verdict.reason}`);
    });

    const card = await step.run("write-text", () => writeCard(event.data));

    const image = await step.invoke("render-image", {
      function: renderCardImage,
      data: { text: card.text },
    });

    await step.run("deliver", () =>
      sendCard({ to: event.data.to, cardId: event.data.cardId }),
    );

    return { text: card.text, image: image.url };
  },
);
