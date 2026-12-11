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
