import type { GetStepTools } from "inngest";
import { cardChannel, timelineEntry } from "@/inngest/channel";
import { inngest } from "@/inngest/client";
import { cardOpened, cardOpenedBefore, type CardOpen } from "@/inngest/card-shop/events";
import { insertRows } from "@/inngest/card-shop/fakes";
import { isSessionId } from "@/lib/session";

/**
 * Day 11, from `days/11-batch-the-boring-stuff`.
 * Ids, events, timeout, and step names are theirs. The publish after the
 * insert is the timeline, so a session can see each billed write.
 */
export const recordOpens = inngest.createFunction(
  {
    id: "record-opens",
    triggers: [cardOpened],
    // The reference uses maxSize 50. This plan caps batch size at 5;
    // a larger value rejects the whole app sync.
    batchEvents: { maxSize: 5, timeout: "5s" },
  },
  async ({ events, step }) => {
    const opens = events.map((event) => event.data);
    const inserted = await step.run("insert-opens", () => insertRows("card_opens", opens));
    await publishWrite(step, opens, true);
    return inserted;
  },
);

// No batching: every open is its own run and its own billed warehouse write.
export const recordOpensBefore = inngest.createFunction(
  { id: "record-opens-before", triggers: [cardOpenedBefore] },
  async ({ event, step }) => {
    const inserted = await step.run("insert-open", () => insertRows("card_opens", [event.data]));
    await publishWrite(step, [event.data], false);
    return inserted;
  },
);

async function publishWrite(
  step: GetStepTools<typeof inngest>,
  opens: CardOpen[],
  batched: boolean,
): Promise<void> {
  const sessionId = opens.find((open) => open.sessionId)?.sessionId;
  if (!sessionId || !isSessionId(sessionId)) return;
  const rows = opens.length;
  const first = opens[0];
  const last = opens[opens.length - 1];
  const stamp = `${first?.cardId ?? "x"}-${digits(first?.openedAt)}-${last?.cardId ?? "x"}-${digits(last?.openedAt)}`;
  const id = `warehouse-${rows}-${stamp}`;
  const rowLabel = rows === 1 ? "1 row" : `${rows} rows`;
  await step.realtime.publish(
    id,
    cardChannel({ sessionId }).timeline,
    timelineEntry({
      id,
      emoji: "📦",
      title: `The warehouse billed 1 write for ${rowLabel}.`,
      detail: batched
        ? `insert-opens wrote ${rows} opens into card_opens. The warehouse bills per write, not per row.`
        : `insert-open wrote 1 open into card_opens. No batch, so this open is its own bill.`,
      primitive: batched ? "batch" : "step.run",
      meters: { hoursWasted: 0, cardProgress: 0 },
      phase: "finishing",
      preserveCounters: true,
    }),
  );
}

function digits(value: string | undefined): string {
  return (value ?? "").replace(/[^0-9]/g, "");
}
