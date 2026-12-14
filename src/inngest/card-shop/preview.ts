import type { GetStepTools } from "inngest";
import { cardChannel, timelineEntry } from "@/inngest/channel";
import { inngest } from "@/inngest/client";
import { cardEdited, cardEditedBefore, type CardEdit } from "@/inngest/card-shop/events";
import { writeCard } from "@/inngest/card-shop/fakes";
import { isSessionId } from "@/lib/session";

/**
 * Day 8, from `days/08-wait-for-quiet`.
 *
 * `debounce` waits until edits to one card go quiet, then runs once with the
 * latest prompt. The key is `event.data.cardId`. `sessionId` is not part of it.
 * `writeCard`'s own timeline note uses the id `write-text` and only publishes
 * for a session id, so these rows are separate and one per bill.
 */
export const regeneratePreview = inngest.createFunction(
  {
    id: "regenerate-preview",
    triggers: [cardEdited],
    // Wait for 3 quiet seconds per card, then use the latest edit
    debounce: { key: "event.data.cardId", period: "3s" },
  },
  async ({ event, step }) => {
    const card = await step.run("write-preview", () => writeCard({ prompt: event.data.prompt }));
    await publishBill(step, event.data, true);
    return card;
  },
);

// No debounce: every keystroke-sized edit starts its own run and bills its own LLM call.
export const regeneratePreviewBefore = inngest.createFunction(
  { id: "regenerate-preview-before", triggers: [cardEditedBefore] },
  async ({ event, step }) => {
    const card = await step.run("write-preview", () => writeCard({ prompt: event.data.prompt }));
    await publishBill(step, event.data, false);
    return card;
  },
);

async function publishBill(
  step: GetStepTools<typeof inngest>,
  data: CardEdit,
  debounced: boolean,
): Promise<void> {
  if (!data.sessionId || !isSessionId(data.sessionId)) return;
  await step.realtime.publish(
    `preview-${data.cardId}-${data.prompt.length}`,
    cardChannel({ sessionId: data.sessionId }).timeline,
    timelineEntry({
      id: `preview-${data.cardId}-${data.prompt.length}`,
      emoji: "⌨️",
      title: debounced
        ? `Dave went quiet. ${data.cardId} was billed once.`
        : `Every keystroke billed ${data.cardId}.`,
      detail: `write-preview used "${data.prompt}".`,
      primitive: debounced ? "debounce" : "step.run",
      meters: { hoursWasted: 0, cardProgress: 0 },
      phase: "rewriting",
      preserveCounters: true,
    }),
  );
}
