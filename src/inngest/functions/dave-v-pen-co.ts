import { inngest } from "@/inngest/client";
import {
  cardChannel,
  timelineEntry,
  type Meters,
} from "@/inngest/channel";
import { notifyDavesLawyer } from "@/inngest/lawyer";
import { runQuest } from "@/inngest/quest";
import {
  juryReturned,
  LAWSUIT_BEATS,
  lawsuitTrigger,
  sleepMs,
  type LawsuitOutcome,
  type LawsuitResult,
} from "@/inngest/story";

/**
 * dave-v-pen-co
 *
 * PRIMITIVE 3 — Invoke target. The card workflow calls this with step.invoke
 * and waits for this return value. It is a separate function so the lawsuit
 * has its own retries, its own onFailure, and its own run in the dashboard.
 *
 * PRIMITIVE 4 — step.waitForEvent. After the theatrics, the trial pauses
 * until `court/jury.returned` arrives with the same session id, or two real
 * minutes pass and the court calls a mistrial.
 */
export const daveVPenCo = inngest.createFunction(
  {
    id: "dave-v-pen-co",
    triggers: lawsuitTrigger,
    retries: 2,
    onFailure: async ({ error, event, step }) => {
      await notifyDavesLawyer({ step, event, error });
    },
  },
  async ({ event, step }) => {
    const { sessionId, hoursWasted, cardProgress } = event.data;
    const channel = cardChannel({ sessionId });
    let meters: Meters = { hoursWasted, cardProgress };

    // PRIMITIVE 1 — Durable steps inside the invoked lawsuit.
    for (const beat of LAWSUIT_BEATS) {
      meters = await runQuest({
        step,
        channel,
        meters,
        quest: beat,
        phase: "suing",
      });
    }

    // PRIMITIVE 4 — Wait for the jury. `match` ties the waiting run to this
    // session, so a verdict for some other card cannot wander in.
    await step.realtime.publish(
      "jury-is-out",
      channel.timeline,
      timelineEntry({
        id: "jury-is-out",
        emoji: "🧑‍⚖️",
        title: "The jury is out.",
        detail:
          "step.waitForEvent is paused on court/jury.returned, matched to this session. They have two real minutes. After that it is a mistrial, and Dave still has to finish the card.",
        primitive: "step.waitForEvent",
        meters,
        phase: "awaiting-jury",
        awaitingJury: true,
      }),
    );

    const jury = await step.waitForEvent("wait-for-the-jury", {
      event: juryReturned,
      timeout: "2m",
      match: "data.sessionId",
    });

    let outcome: LawsuitOutcome = "mistrial";
    let headline = "Mistrial. The jury went to lunch and achieved orbit.";
    let award =
      "Two real minutes passed with no court/jury.returned event. Dave is awarded nothing, including closure.";

    if (jury?.data.verdict === "dave-wins") {
      outcome = "dave-wins";
      headline = "The jury finds for Dave, in the amount of $3.50.";
      award =
        "Pen Co. is ordered to pay Dave the exact price of the pen, which he will frame and not spend. The invoked lawsuit returns this to the card.";
    } else if (jury?.data.verdict === "pen-co-wins") {
      outcome = "pen-co-wins";
      headline = "The jury finds for Pen Co.";
      award =
        "Dave is sentenced to pencil. The pen is released on its own recognizance. The invoked lawsuit returns this to the card.";
    }

    await step.sleep("sleep-hear-the-verdict", sleepMs(1));
    const heard = {
      hoursWasted: meters.hoursWasted + 1,
      cardProgress: meters.cardProgress,
    };
    meters = await step.run("hear-the-verdict", () => heard);

    await step.realtime.publish(
      "verdict-announced",
      channel.timeline,
      timelineEntry({
        id: "verdict-announced",
        emoji: outcome === "mistrial" ? "🍽️" : outcome === "dave-wins" ? "🏆" : "✏️",
        title: headline,
        detail: award,
        primitive: "step.waitForEvent",
        meters,
        hoursDelta: 1,
        phase: "verdict",
        awaitingJury: false,
      }),
    );

    const result: LawsuitResult = {
      outcome,
      headline,
      award,
      hoursWasted: meters.hoursWasted,
      cardProgress: meters.cardProgress,
    };

    return result;
  },
);
