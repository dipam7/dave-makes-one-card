import { NonRetriableError } from "inngest";
import { cardChannel, timelineEntry } from "@/inngest/channel";
import { inngest } from "@/inngest/client";
import { drafts } from "@/inngest/card-shop/drafts";
import {
  cardApproved,
  cardDeleted,
  cardRequested,
  cardScheduled,
  cleanupRequested,
  invokedWithText,
} from "@/inngest/card-shop/events";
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
 * skips delivery.
 * Day 5 (`days/05-deliver-on-the-25th/src/functions.ts`): after a yes,
 * `schedule-delivery` sleeps until `deliverAt` and `cancelOn` `card/deleted`
 * stops it. `cleanup-drafts` runs nightly or on `drafts/cleanup.requested`.
 *
 * Step ids, the invoke id, the event name, and the error string match the
 * course. The timeline rows are Dave's copy on top of those steps.
 *
 * Their timeout is `process.env.DRAFT_TTL ?? "48h"`. An unset `DRAFT_TTL`
 * waits 45 real seconds so the live demo can show expiry. Set `DRAFT_TTL`
 * (for example `48h`) to use their window. It is not required.
 *
 * Their delivery date is whenever the sender picks. An unset `DELIVER_IN`
 * schedules 35 real seconds out so the demo can show the sleep and a cancel.
 * Set `DELIVER_IN` (for example `14d`) for a real holiday. It is not required.
 */
export const renderCardImage = inngest.createFunction(
  {
    id: "render-card-image",
    retries: 10,
    triggers: [invokedWithText],
    // Day 7, from days/07-respect-rate-limits. Start at most 4 renders per
    // 10 seconds, just under the provider's 5.
    throttle: { limit: 4, period: "10s" },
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
        detail: "card/approved matched data.cardId. The card is dated, and schedule-delivery holds it.",
        primitive: "step.waitForEvent",
        meters: {
          hoursWasted: hoursAtPublish(event.data.hoursWasted ?? 0, event.data.sentAt ?? 0),
          cardProgress: 0,
        },
        phase: "approval",
        preserveCounters: true,
      }),
    );

    const dated = await step.run("date-the-card", () => ({
      deliverAt: new Date(Date.now() + deliverDelayMs(process.env.DELIVER_IN ?? "35s")).toISOString(),
    }));

    await step.sendEvent(
      "schedule-the-card",
      cardScheduled.create({
        cardId: event.data.cardId,
        to: event.data.to,
        deliverAt: dated.deliverAt,
        hoursWasted: event.data.hoursWasted,
        sentAt: event.data.sentAt,
      }),
    );

    return {
      status: "scheduled" as const,
      text: card.text,
      image: image.url,
      deliverAt: dated.deliverAt,
    };
  },
);

/**
 * Day 5, from `days/05-deliver-on-the-25th/src/functions.ts`.
 * Sleep until the date. `cancelOn` ends the run if this card is deleted,
 * and `deliver` never runs.
 */
export const scheduleDelivery = inngest.createFunction(
  {
    id: "schedule-delivery",
    triggers: [cardScheduled],
    cancelOn: [{ event: cardDeleted, match: "data.cardId" }],
  },
  async ({ event, step }) => {
    const channel = cardChannel({ sessionId: event.data.cardId });
    const meters = {
      hoursWasted: hoursAtPublish(event.data.hoursWasted ?? 0, event.data.sentAt ?? 0),
      cardProgress: 0,
    };

    await step.realtime.publish(
      "announce-the-date",
      channel.timeline,
      timelineEntry({
        id: "wait-for-delivery-date",
        emoji: "📅",
        title: "Dave is holding the card until the delivery minute.",
        detail: `step.sleepUntil waits for ${event.data.deliverAt}. cancelOn is listening for card/deleted on this cardId. Nothing is mailed yet.`,
        primitive: "step.sleep",
        meters,
        phase: "approval",
        awaitingDelivery: true,
        preserveCounters: true,
        seal: "dated",
      }),
    );

    await step.sleepUntil("wait-for-delivery-date", event.data.deliverAt);

    await step.realtime.publish(
      "the-delivery-minute",
      channel.timeline,
      timelineEntry({
        id: "the-delivery-minute",
        emoji: "🎄",
        title: "The delivery minute arrived.",
        detail: "sleepUntil woke up. cancelOn did not fire. deliver runs now.",
        primitive: "step.sleep",
        meters: {
          hoursWasted: hoursAtPublish(event.data.hoursWasted ?? 0, event.data.sentAt ?? 0),
          cardProgress: 0,
        },
        phase: "done",
        preserveCounters: true,
        mailed: true,
        seal: "sent",
      }),
    );

    await step.run("deliver", () => sendCard(event.data));
  },
);

/**
 * The delete event is what `cancelOn` listens for. This sibling only tells
 * the timeline, so the wax can say VOID. It does not deliver anything.
 */
export const noteCardDeleted = inngest.createFunction(
  {
    id: "note-card-deleted",
    triggers: [cardDeleted],
  },
  async ({ event, step }) => {
    const channel = cardChannel({ sessionId: event.data.cardId });
    await step.realtime.publish(
      "card-cancelled",
      channel.timeline,
      timelineEntry({
        id: "card-cancelled",
        emoji: "🗑️",
        title: "The sender deleted the card. Nothing was sent.",
        detail: "cancelOn matched data.cardId and ended schedule-delivery. deliver did not run.",
        primitive: "cancelOn",
        meters: {
          hoursWasted: hoursAtPublish(event.data.hoursWasted ?? 0, event.data.sentAt ?? 0),
          cardProgress: 0,
        },
        phase: "failed",
        preserveCounters: true,
        seal: "void",
      }),
    );
  },
);

/** Day 5 nightly cleanup, or on demand via `drafts/cleanup.requested`. */
export const cleanupDrafts = inngest.createFunction(
  {
    id: "cleanup-drafts",
    triggers: [{ cron: "TZ=America/New_York 0 3 * * *" }, cleanupRequested],
  },
  async ({ event, step }) => {
    const deleted = await step.run("delete-stale", () => drafts.deleteOlderThan("7d"));
    const data = cleanupData(event.data);
    if (data?.sessionId) {
      await step.realtime.publish(
        "drawer-cleaned",
        cardChannel({ sessionId: data.sessionId }).timeline,
        timelineEntry({
          id: `drawer-cleaned-${data.sentAt ?? "cron"}`,
          emoji: "🧹",
          title: `The drawer was cleaned. ${deleted} stale draft${deleted === 1 ? "" : "s"} removed.`,
          detail:
            "cleanup-drafts ran on drafts/cleanup.requested. The cron is TZ=America/New_York 0 3 * * *, which is 3am. This click is the on-demand trigger.",
          primitive: "step.run",
          meters: {
            hoursWasted: hoursAtPublish(data.hoursWasted ?? 0, data.sentAt ?? 0),
            cardProgress: 0,
          },
          phase: "finishing",
          preserveCounters: true,
        }),
      );
    }
    return { deleted };
  },
);

const UNIT_MS: Record<string, number> = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };

function cleanupData(data: unknown): { sessionId?: string; hoursWasted?: number; sentAt?: number } | null {
  if (!data || typeof data !== "object" || !("sessionId" in data)) return null;
  return data as { sessionId?: string; hoursWasted?: number; sentAt?: number };
}

function deliverDelayMs(raw: string): number {
  const match = /^(\d+)([smhd])$/.exec(raw.trim());
  if (!match) return 35_000;
  return Number(match[1]) * UNIT_MS[match[2]];
}
