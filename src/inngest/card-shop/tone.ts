import type { GetStepTools } from "inngest";
import { experiment } from "inngest";
import { createScorer } from "inngest/experimental";
import { z } from "zod";
import { cardChannel, timelineEntry } from "@/inngest/channel";
import { inngest } from "@/inngest/client";
import { cardReacted, cardToneRequested, type ToneCard } from "@/inngest/card-shop/events";
import { sendCard, writeCard } from "@/inngest/card-shop/fakes";
import { isSessionId } from "@/lib/session";

/**
 * Day 12, from `days/12-measure-what-works`.
 *
 * Their function id is `create-card` and their trigger is `card/requested`.
 * Those are Days 1–5, so this burst is `create-card-tone` on
 * `card/tone.requested`. The scorer id, the experiment, the steps, and
 * `card/reacted` are theirs. The publishes are the timeline.
 *
 * The course source defaults the reaction wait to "7d". Their experiment-40
 * scenario sets REACTION_TTL=60s. Unset here, the demo waits 90s so the
 * UI can resend a missed reaction at 6s, 8s, and 16s before the scorer
 * gives up.
 */
const reactionSchema = z.object({
  cardId: z.string(),
  // The reference schema is `{ cardId }`. sessionId only routes the timeline.
  sessionId: z.string().optional(),
});

export const reactionScorer = createScorer(
  inngest,
  { id: "score-recipient-reaction", schema: reactionSchema },
  async ({ event, step }) => {
    const reaction = await step.waitForEvent("wait-for-reaction", {
      event: cardReacted,
      timeout: process.env.REACTION_TTL ?? "90s",
      match: "data.cardId",
    });
    if (reaction === null) {
      await publishReaction(step, event.data, null);
      return null;
    }

    await publishReaction(step, event.data, reaction.data.loved);
    return { name: "recipient-loved-it", value: reaction.data.loved };
  },
);

export const createCardTone = inngest.createFunction(
  { id: "create-card-tone", triggers: [cardToneRequested] },
  async ({ event, step, group, defer }) => {
    const { prompt } = event.data;

    const { result, variant, experimentRef } = await group.experiment("card-tone", {
      variants: {
        classic: () => step.run("write-classic", () => writeCard({ prompt, variant: "classic" })),
        warm: () => step.run("write-warm", () => writeCard({ prompt, variant: "warm" })),
      },
      select: experiment.weighted({ classic: 50, warm: 50 }),
    });

    await step.score("score-length", { name: "fits-on-card", value: result.text.length <= 280 });

    defer("score-reaction", {
      function: reactionScorer,
      data: { cardId: event.data.cardId, sessionId: event.data.sessionId },
      experiment: experimentRef,
    });

    await step.run("deliver", () => sendCard(event.data));
    await publishVariant(step, event.data, variant, result.text.length <= 280);

    return { variant };
  },
);

async function publishVariant(
  step: GetStepTools<typeof inngest>,
  data: ToneCard,
  variant: string,
  fits: boolean,
): Promise<void> {
  if (!data.sessionId || !isSessionId(data.sessionId)) return;
  const id = `tone-${data.cardId}-${variant}`;
  await step.realtime.publish(
    id,
    cardChannel({ sessionId: data.sessionId }).timeline,
    timelineEntry({
      id,
      emoji: variant === "warm" ? "🕯️" : "✉️",
      title: `${data.cardId} got the ${variant} prompt.`,
      detail: fits
        ? `${data.cardId} is ${variant}. fits-on-card is true. The sentence fits in 280 characters.`
        : `${data.cardId} is ${variant}. fits-on-card is false. The sentence runs past 280 characters.`,
      primitive: "eval",
      meters: { hoursWasted: 0, cardProgress: 0 },
      phase: "critique",
      preserveCounters: true,
    }),
  );
}

async function publishReaction(
  step: GetStepTools<typeof inngest>,
  data: { cardId: string; sessionId?: string },
  loved: boolean | null,
): Promise<void> {
  if (!data.sessionId || !isSessionId(data.sessionId)) return;
  const mark = loved === null ? "quiet" : loved ? "loved" : "meh";
  const id = `tone-react-${data.cardId}-${mark}`;
  await step.realtime.publish(
    id,
    cardChannel({ sessionId: data.sessionId }).timeline,
    timelineEntry({
      id,
      emoji: loved === null ? "⌛" : loved ? "❤️" : "😐",
      title:
        loved === null
          ? `${data.cardId} never said.`
          : loved
            ? `${data.cardId} loved it.`
            : `${data.cardId} shrugged.`,
      detail:
        loved === null
          ? `wait-for-reaction timed out. recipient-loved-it has no score.`
          : `recipient-loved-it is ${loved}. The score is credited to the prompt that wrote ${data.cardId}.`,
      primitive: "eval",
      meters: { hoursWasted: 0, cardProgress: 0 },
      phase: "critique",
      preserveCounters: true,
    }),
  );
}
