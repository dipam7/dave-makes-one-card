import { NonRetriableError } from "inngest";
import {
  advance,
  cardChannel,
  timelineEntry,
  ZERO_METERS,
  type Meters,
} from "@/inngest/channel";
import { inngest } from "@/inngest/client";
import { daveVPenCo } from "@/inngest/functions/dave-v-pen-co";
import { notifyDavesLawyer } from "@/inngest/lawyer";
import { runQuest } from "@/inngest/quest";
import {
  cardLineFor,
  daveStarted,
  FINISH_QUESTS,
  SIDE_QUESTS,
} from "@/inngest/story";

/**
 * dave-makes-card
 *
 * Dave is making one holiday card. He is not, for a long time, making the
 * card. Each side quest is a durable step plus a short sleep: one Dave-hour
 * is two real seconds.
 *
 * The pen leak throws NonRetriableError inside step.run. Inngest does not
 * retry that step. The failure is rethrown into this function as a StepError,
 * and we catch it so the mess can become a lawsuit instead of a dead run.
 */
export const daveMakesCard = inngest.createFunction(
  {
    id: "dave-makes-card",
    triggers: daveStarted,
    // A normal error would be retried this many times. The pen leak opts out
    // by throwing NonRetriableError, so that step runs once.
    retries: 4,
    onFailure: async ({ error, event, step }) => {
      await notifyDavesLawyer({ step, event, error });
    },
  },
  async ({ event, step }) => {
    const { sessionId } = event.data;
    const channel = cardChannel({ sessionId });
    let meters: Meters = ZERO_METERS;

    const opened = advance(meters, 0, 1);
    meters = await step.run("sit-down", () => opened);
    await step.realtime.publish(
      "sit-down-publish",
      channel.timeline,
      timelineEntry({
        id: "sit-down",
        emoji: "🪑",
        title: "Dave sits down to make one holiday card.",
        detail:
          "He says this out loud, so it is binding. Estimated time: twenty minutes. He will not be close.",
        primitive: "step.run",
        meters,
        progressDelta: meters.cardProgress,
        phase: "working",
      }),
    );

    // Uncaught on purpose. This is not the pen leak. It fails the whole
    // function so onFailure can log that Dave's lawyer has been notified.
    // Open the page with ?sabotage=1.
    if (event.data.sabotage === true) {
      await step.realtime.publish(
        "dave-sets-the-draft-on-fire",
        channel.timeline,
        timelineEntry({
          id: "dave-sets-the-draft-on-fire",
          emoji: "🔥",
          title: "Dave sets the only draft on fire, for science.",
          detail:
            "This NonRetriableError is not caught. The function fails, and onFailure is who calls the lawyer.",
          primitive: "NonRetriableError",
          meters,
          phase: "failed",
        }),
      );
      throw new NonRetriableError(
        "Dave set the only draft on fire to see if the card would retry itself. It will not.",
      );
    }

    // PRIMITIVE 1 — Durable steps (step.run). A chain of side quests.
    // runQuest also sleeps, because Dave experiences each one as hours.
    for (const quest of SIDE_QUESTS) {
      meters = await runQuest({
        step,
        channel,
        meters,
        quest,
        phase: "working",
      });
    }

    // PRIMITIVE 2 — Fail fast (NonRetriableError).
    // Thrown inside the step so Inngest skips retries. Caught here, as a
    // StepError, so Dave can sue somebody instead of ending the run.
    // onFailure does not run for this path. Nothing was left uncaught.
    let leaked = false;
    try {
      await step.run("the-pen-leaks", async () => {
        throw new NonRetriableError(
          "The pen leaked ink everywhere. Retrying would only manufacture more ink.",
        );
      });
    } catch (error) {
      leaked = true;
      const reason = error instanceof Error ? error.message : "The pen leaked.";
      const before = meters.cardProgress;
      const mopped = advance(meters, 1, -8);
      meters = await step.run("mop-the-ink", () => mopped);
      await step.realtime.publish(
        "the-pen-leaked",
        channel.timeline,
        timelineEntry({
          id: "the-pen-leaked",
          emoji: "💦",
          title: "The pen leaks ink everywhere.",
          detail: `${reason} Inngest did not retry the step. Dave caught the failure and is already looking up the word “tort.”`,
          primitive: "NonRetriableError",
          meters,
          hoursDelta: 1,
          progressDelta: meters.cardProgress - before,
          phase: "leaked",
        }),
      );
    }

    if (!leaked) {
      throw new NonRetriableError(
        "The pen was supposed to betray Dave, and somehow it did not.",
      );
    }

    // PRIMITIVE 3 — Invoke. dave-v-pen-co runs as its own function.
    // The card does not continue until that function returns a verdict.
    await step.realtime.publish(
      "invoke-the-lawsuit",
      channel.timeline,
      timelineEntry({
        id: "invoke-the-lawsuit",
        emoji: "📨",
        title: "Dave invokes dave-v-pen-co.",
        detail:
          "step.invoke starts the lawsuit and waits for it. Hire a lawyer, file the complaint, survive discovery, sketch the judge, then wait on the jury.",
        primitive: "step.invoke",
        meters,
        phase: "suing",
      }),
    );

    const lawsuit = await step.invoke("sue-the-pen-company", {
      function: daveVPenCo,
      data: {
        sessionId,
        hoursWasted: meters.hoursWasted,
        cardProgress: meters.cardProgress,
      },
      timeout: "5m",
    });

    meters = {
      hoursWasted: lawsuit.hoursWasted,
      cardProgress: lawsuit.cardProgress,
    };

    await step.realtime.publish(
      "lawsuit-returns",
      channel.timeline,
      timelineEntry({
        id: "lawsuit-returns",
        emoji: "📬",
        title: "The lawsuit returns to the card.",
        detail: `${lawsuit.headline} ${lawsuit.award}`,
        primitive: "step.invoke",
        meters,
        phase: "verdict",
      }),
    );

    // ---------------------------------------------------------------------
    // TODO(later batches): insert the remaining side quests HERE, after the
    // lawsuit and before Dave panic-finishes the card, while progress is
    // still embarrassing.
    //
    // 5. Sleep and cancelOn — a 5-hour oil portrait of Grandma.
    //    He can abandon it when he gets up for snacks.
    // 6. Concurrency — the lawyer handles one case per client.
    // 7. Throttle — photo prints. The printer takes one sheet at a time.
    // 8. Debounce — Dave mashes refresh on the court website.
    //    Only the last refresh should count.
    // 9. Fan-out — depositions of the cat, the barista, and the pen.
    // 10. Priority — if Grandma calls, her card goes first.
    // 11. Batch — legal paperwork filed in one stack.
    // 12. Agent evals — a local art critic scores the card. No paid model API.
    // ---------------------------------------------------------------------

    for (const quest of FINISH_QUESTS) {
      meters = await runQuest({
        step,
        channel,
        meters,
        quest,
        phase: "finishing",
        forceComplete: quest.id === "sign-the-card",
      });
    }

    const cardLine = cardLineFor(lawsuit.outcome);
    await step.realtime.publish(
      "the-card-is-done",
      channel.timeline,
      timelineEntry({
        id: "the-card-is-done",
        emoji: "🎄",
        title: "The card is finished.",
        detail:
          "One card. A pile of Dave-hours. He is not going to talk about it, except he already wrote it down.",
        primitive: "step.run",
        meters,
        phase: "done",
        cardLine,
      }),
    );

    return {
      sessionId,
      outcome: lawsuit.outcome,
      hoursWasted: meters.hoursWasted,
      cardProgress: meters.cardProgress,
      cardLine,
    };
  },
);
