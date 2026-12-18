import { eventType, invoke, staticSchema } from "inngest";
import type { Chaos } from "@/inngest/card-shop/chaos";

/**
 * Day 1 event, from `days/01-survive-failure/src/events.ts`.
 * `hoursWasted`, `sentAt`, and `chaos` are the bits this app adds so the
 * timeline can show a real Dave-hour and so the image fake can fail on cue.
 * The course passes `chaos` the same way, on `event.data`.
 */
export type CardRequest = {
  cardId: string;
  prompt: string;
  to: string;
  hoursWasted?: number;
  sentAt?: number;
  chaos?: Chaos;
};

export const cardRequested = eventType("card/requested", {
  schema: staticSchema<CardRequest>(),
});

/** Day 4, from `days/04-wait-for-a-human/src/events.ts`. */
export const cardApproved = eventType("card/approved", {
  schema: staticSchema<{ cardId: string }>(),
});

/**
 * Day 5, from `days/05-deliver-on-the-25th/src/events.ts`.
 * `hoursWasted` and `sentAt` are optional so the timeline can show a Dave-hour.
 */
export type ScheduledCard = {
  cardId: string;
  to: string;
  deliverAt: string;
  hoursWasted?: number;
  sentAt?: number;
};

export const cardScheduled = eventType("card/scheduled", {
  schema: staticSchema<ScheduledCard>(),
});

export const cardDeleted = eventType("card/deleted", {
  schema: staticSchema<{ cardId: string; hoursWasted?: number; sentAt?: number }>(),
});

export const cleanupRequested = eventType("drafts/cleanup.requested", {
  schema: staticSchema<{ sessionId?: string; hoursWasted?: number; sentAt?: number }>(),
});

/**
 * Day 6 card, from `days/06-one-user-per-lane/src/events.ts`.
 * `sessionId` is only so this app can draw the delivery order on one timeline.
 * The concurrency key is `accountId`, as in their function.
 */
export type BurstCard = {
  cardId: string;
  prompt: string;
  to: string;
  accountId: string;
  sessionId?: string;
};

/**
 * Their keyed function listens on `card/requested`. This app's Days 1–5
 * `create-card` already owns that event, so the burst uses `card/burst.requested`
 * and their `card/requested.before` name for the shared lane.
 */
export const cardBurstRequested = eventType("card/burst.requested", {
  schema: staticSchema<BurstCard>(),
});

export const cardRequestedBefore = eventType("card/requested.before", {
  schema: staticSchema<BurstCard>(),
});

/**
 * Day 7 burst. Their fixed path uses `card/requested` and the before path
 * uses `card/requested.before`. Both names are already taken (Days 1–5 and
 * Day 6), so these are `card/rate.requested` and `card/rate.requested.before`.
 */
export type RateCard = {
  cardId: string;
  prompt: string;
  to: string;
  sessionId?: string;
};

export const cardRateRequested = eventType("card/rate.requested", {
  schema: staticSchema<RateCard>(),
});

export const cardRateRequestedBefore = eventType("card/rate.requested.before", {
  schema: staticSchema<RateCard>(),
});

/**
 * Day 8 edit, from `days/08-wait-for-quiet/src/events.ts`.
 * `sessionId` is only for this app's timeline. The debounce key stays `cardId`.
 */
export type CardEdit = {
  cardId: string;
  prompt: string;
  sessionId?: string;
};

export const cardEdited = eventType("card/edited", {
  schema: staticSchema<CardEdit>(),
});

export const cardEditedBefore = eventType("card/edited.before", {
  schema: staticSchema<CardEdit>(),
});

/**
 * Day 9, from `days/09-send-to-everyone/src/events.ts`.
 * `chaos` is the course's mail failure script. It is not part of their type,
 * and the static schema lets it through so delivery #25 can fail once.
 */
export type BulkSend = {
  cardId: string;
  recipients: string[];
  chaos?: Chaos;
};

export const cardBulkSend = eventType("card/bulk-send", {
  schema: staticSchema<BulkSend>(),
});

export const cardBulkSendBefore = eventType("card/bulk-send.before", {
  schema: staticSchema<BulkSend>(),
});

export const deliveryRequested = eventType("card/delivery.requested", {
  schema: staticSchema<{ cardId: string; to: string }>(),
});

/**
 * Day 10, from `days/10-paid-users-first/src/events.ts`.
 * Their events are `card/requested` and `card/requested.before`, already used
 * by Days 1–5 and Day 6, so these are `card/priority.requested` and
 * `card/priority.requested.before`. `sessionId` is only for the timeline.
 */
export type PriorityCard = {
  cardId: string;
  prompt: string;
  to: string;
  plan: "free" | "pro";
  sessionId?: string;
};

export const cardPriorityRequested = eventType("card/priority.requested", {
  schema: staticSchema<PriorityCard>(),
});

export const cardPriorityRequestedBefore = eventType("card/priority.requested.before", {
  schema: staticSchema<PriorityCard>(),
});

/**
 * Day 11, from `days/11-batch-the-boring-stuff/src/events.ts`.
 * `record-opens` and `card/opened` were free, so the names stay theirs.
 * `sessionId` is only for the timeline.
 */
export type CardOpen = {
  cardId: string;
  openedAt: string;
  sessionId?: string;
};

export const cardOpened = eventType("card/opened", {
  schema: staticSchema<CardOpen>(),
});

export const cardOpenedBefore = eventType("card/opened.before", {
  schema: staticSchema<CardOpen>(),
});

/**
 * Day 12, from `days/12-measure-what-works/src/events.ts`.
 * Their request event is `card/requested`, already used by Days 1–5, so this
 * burst is `card/tone.requested`. `card/reacted` was free. `sessionId` is
 * only for the timeline.
 */
export type ToneCard = {
  cardId: string;
  prompt: string;
  to: string;
  sessionId?: string;
};

export const cardToneRequested = eventType("card/tone.requested", {
  schema: staticSchema<ToneCard>(),
});

export type CardReaction = {
  cardId: string;
  loved: boolean;
  sessionId?: string;
};

export const cardReacted = eventType("card/reacted", {
  schema: staticSchema<CardReaction>(),
});

/** Day 3 invoke payload, from `days/03-split-the-work/src/events.ts`. */
export const invokedWithText = invoke(
  staticSchema<{
    text: string;
    cardId?: string;
    hoursWasted?: number;
    sentAt?: number;
    chaos?: Chaos;
  }>(),
);
