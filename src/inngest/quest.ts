import type { GetStepTools } from "inngest";
import {
  advance,
  cardChannel,
  timelineEntry,
  type Meters,
  type StoryPhase,
} from "@/inngest/channel";
import type { inngest } from "@/inngest/client";
import { sleepMs, type Quest } from "@/inngest/story";

type Step = GetStepTools<typeof inngest>;
type Channel = ReturnType<typeof cardChannel>;

/**
 * One side quest: announce it, sleep for its Dave-hours, then record the
 * result in a durable step.
 *
 * step.sleep is the compressed clock (see DAVE_HOUR_MS). step.run is the
 * durable write. Both show up on the timeline with their own badge.
 * Step ids are stable, so a replay does not redo the quest.
 */
export async function runQuest(args: {
  step: Step;
  channel: Channel;
  meters: Meters;
  quest: Quest;
  phase: StoryPhase;
  /** Last beat of the card. Lands progress on 100 even if earlier math drifts. */
  forceComplete?: boolean;
}): Promise<Meters> {
  const { step, channel, quest, phase } = args;
  const before = args.meters.cardProgress;

  await step.realtime.publish(
    `announce-${quest.id}`,
    channel.timeline,
    timelineEntry({
      id: `announce-${quest.id}`,
      emoji: quest.emoji,
      title: quest.announce,
      detail: quest.announceDetail,
      primitive: "step.sleep",
      meters: args.meters,
      phase,
    }),
  );

  await step.sleep(`sleep-${quest.id}`, sleepMs(quest.hours));

  const next = advance(args.meters, quest.hours, quest.progress);
  if (args.forceComplete) {
    next.cardProgress = 100;
  }

  const meters = await step.run(quest.id, () => next);

  await step.realtime.publish(
    `did-${quest.id}`,
    channel.timeline,
    timelineEntry({
      id: `did-${quest.id}`,
      emoji: quest.emoji,
      title: quest.title,
      detail: quest.detail,
      primitive: "step.run",
      meters,
      hoursDelta: quest.hours,
      progressDelta: meters.cardProgress - before,
      phase,
    }),
  );

  return meters;
}
