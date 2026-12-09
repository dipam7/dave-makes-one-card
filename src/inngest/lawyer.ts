import {
  cardChannel,
  lawyerNotifiedEntry,
  sessionIdFromFailure,
} from "@/inngest/channel";
import type { inngest } from "@/inngest/client";
import type { GetStepTools } from "inngest";
import { hoursAtPublish } from "@/inngest/story";

type Step = GetStepTools<typeof inngest>;

/**
 * PRIMITIVE 2 — onFailure.
 *
 * Runs only when a function truly fails: retries are exhausted, or a
 * NonRetriableError escapes the handler. The pen leak is caught inside
 * dave-makes-card, so that mess starts a lawsuit instead of this call.
 * Pass `?sabotage=1` when starting a card to fail the run on purpose and
 * see this entry land on the timeline.
 */
export async function notifyDavesLawyer(args: {
  step: Step;
  event: {
    data?: {
      event?: {
        data?: unknown;
      } | null;
    };
  };
  error: Error;
}): Promise<void> {
  console.info(`Dave's lawyer has been notified. ${args.error.message}`);

  const sessionId = sessionIdFromFailure(args.event);
  if (!sessionId) return;

  const data = args.event.data?.event?.data;
  const clock =
    data && typeof data === "object"
      ? (data as { hoursWasted?: unknown; sentAt?: unknown })
      : {};
  const hours =
    typeof clock.hoursWasted === "number" && typeof clock.sentAt === "number"
      ? hoursAtPublish(clock.hoursWasted, clock.sentAt)
      : 0;

  await args.step.realtime.publish(
    "daves-lawyer-notified",
    cardChannel({ sessionId }).timeline,
    lawyerNotifiedEntry(args.error.message, hours),
  );
}
