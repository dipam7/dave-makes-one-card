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
