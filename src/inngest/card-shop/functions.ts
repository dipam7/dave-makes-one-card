import { NonRetriableError } from "inngest";
import { cardChannel, timelineEntry } from "@/inngest/channel";
import { inngest } from "@/inngest/client";
import { drafts } from "@/inngest/card-shop/drafts";
import { cardApproved, cardRequested, invokedWithText } from "@/inngest/card-shop/events";
import { checkPrompt, notifySender, renderImage, sendCard, writeCard } from "@/inngest/card-shop/fakes";
import { hoursAtPublish } from "@/inngest/story";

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
 * Day 4 (`days/04-wait-for-a-human/src/functions.ts`): `save-draft`, then
 * `wait-for-approval` on `card/approved`. A timeout expires the draft and
 * skips `deliver`.
 *
 * Step ids, the invoke id, the event name, and the error string match the
 * course. The timeline rows are Dave's copy on top of those steps.
 *
 * Their timeout is `process.env.DRAFT_TTL ?? "48h"`. An unset `DRAFT_TTL`
 * waits 45 real seconds so the live demo can show expiry. Set `DRAFT_TTL`
 * (for example `48h`) to use their window. It is not required.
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

    await step.run("save-draft", () => drafts.save(event.data.cardId, card.text));

    const channel = cardChannel({ sessionId: event.data.cardId });
    const meters = {
      hoursWasted: hoursAtPublish(event.data.hoursWasted ?? 0, event.data.sentAt ?? 0),
      cardProgress: 0,
    };
    await step.realtime.publish(
      "draft-is-waiting",
      channel.timeline,
      timelineEntry({
        id: "draft-is-waiting",
        emoji: "📬",
        title: "The draft is in the drawer. Dave is waiting for a yes.",
        detail:
          "step.waitForEvent is listening for card/approved with this cardId. Nothing polls. Ignore the button and the draft expires. Nothing has been sent.",
        primitive: "step.waitForEvent",
        meters,
        phase: "approval",
        awaitingApproval: true,
        preserveCounters: true,
        imageUrl: image.url,
      }),
    );

    // Pause until the sender approves, or give up.
    // Course default: process.env.DRAFT_TTL ?? "48h".
    const draftTtl = process.env.DRAFT_TTL ?? "45s";
    const approval = await step.waitForEvent("wait-for-approval", {
      event: cardApproved,
      match: "data.cardId",
      timeout: draftTtl,
    });
    if (approval === null) {
      await step.run("expire-draft", () => drafts.expire(event.data.cardId));
      await step.realtime.publish(
        "draft-expired",
        channel.timeline,
        timelineEntry({
          id: "draft-expired",
          emoji: "🕰️",
          title: "Nobody said yes. The draft expired. Nothing was sent.",
          detail:
            "wait-for-approval returned null. expire-draft ran. deliver did not. The picture stays a draft.",
          primitive: "step.waitForEvent",
          meters: {
            hoursWasted: hoursAtPublish(event.data.hoursWasted ?? 0, event.data.sentAt ?? 0),
            cardProgress: 0,
          },
          phase: "approval",
          preserveCounters: true,
          imageUrl: image.url,
        }),
      );
      return { status: "expired" as const, text: card.text, image: image.url };
    }

    await step.realtime.publish(
      "draft-approved",
      channel.timeline,
      timelineEntry({
        id: "draft-approved",
        emoji: "✅",
        title: "The sender said yes.",
        detail: "card/approved matched data.cardId. The drawer opens, and then deliver runs.",
        primitive: "step.waitForEvent",
        meters: {
          hoursWasted: hoursAtPublish(event.data.hoursWasted ?? 0, event.data.sentAt ?? 0),
          cardProgress: 0,
        },
        phase: "approval",
        preserveCounters: true,
      }),
    );

    await step.run("deliver", () => sendCard(event.data));

    return { status: "delivered" as const, text: card.text, image: image.url };
  },
);
