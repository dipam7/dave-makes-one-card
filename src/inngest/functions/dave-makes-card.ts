import { NonRetriableError } from "inngest";
import {
  advance,
  cardChannel,
  timelineEntry,
  ZERO_METERS,
  type Meters,
} from "@/inngest/channel";
import { createCard } from "@/inngest/card-shop/functions";
import { critiqueCard, evaluateCritique, LOCAL_MODEL } from "@/inngest/critic";
import { inngest } from "@/inngest/client";
import { daveVPenCo } from "@/inngest/functions/dave-v-pen-co";
import { oilPortrait } from "@/inngest/functions/oil-portrait";
import { notifyDavesLawyer } from "@/inngest/lawyer";
import { runQuest } from "@/inngest/quest";
import {
  cardAnnounced,
  cardLineFor,
  daveStarted,
  draftQueued,
  errandRequested,
  ideaAdded,
  FINISH_QUESTS,
  greetingCommitted,
  PORTRAIT_HOURS,
  PRINT_COPIES,
  reprintRequested,
  SIDE_QUESTS,
  sleepMs,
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

    // PRIMITIVE 5 — Sleep + cancelOn. The sitting is its own function so
    // walking out cancels the portrait and not the card.
    let satThroughIt = false;
    try {
      const portrait = await step.invoke("sit-for-the-oil-portrait", {
        function: oilPortrait,
        data: {
          sessionId,
          hoursWasted: meters.hoursWasted,
          cardProgress: meters.cardProgress,
        },
        timeout: "30s",
      });
      satThroughIt = portrait.finished === true;
    } catch (error) {
      satThroughIt = false;
      const message = error instanceof Error ? error.message : "cancelled";
      await step.run("remember-why-he-stood-up", () => message);
    }

    if (satThroughIt) {
      const before = meters.cardProgress;
      const next = advance(meters, PORTRAIT_HOURS, 6);
      meters = await step.run("frame-the-portrait", () => next);
      await step.realtime.publish(
        "portrait-finished",
        channel.timeline,
        timelineEntry({
          id: "portrait-finished",
          emoji: "🎨",
          title: "Five Dave-hours later, the painting is done.",
          detail:
            "It looks like a ham wearing a cardigan. The painter calls it a likeness. Dave pays in compliments, which the painter does not accept.",
          primitive: "cancelOn",
          meters,
          hoursDelta: PORTRAIT_HOURS,
          progressDelta: meters.cardProgress - before,
          phase: "sitting",
        }),
      );
    } else {
      const before = meters.cardProgress;
      const next = advance(meters, 1, 1);
      meters = await step.run("abandon-the-portrait", () => next);
      await step.realtime.publish(
        "portrait-unfinished",
        channel.timeline,
        timelineEntry({
          id: "portrait-unfinished",
          emoji: "🚶",
          title: "Dave walks out. The painting is unfinished.",
          detail:
            "cancelOn ended the sitting. The canvas is a smear and one worried eye. The painter keeps the deposit, which was a handshake.",
          primitive: "cancelOn",
          meters,
          hoursDelta: 1,
          progressDelta: meters.cardProgress - before,
          phase: "sitting",
        }),
      );
    }

    // PRIMITIVE 7 — Debounce. The button sends a burst of drafts. Only the
    // last quiet one is committed, then it wakes this wait.
    await step.realtime.publish(
      "rewrite-the-greeting",
      channel.timeline,
      timelineEntry({
        id: "rewrite-the-greeting",
        emoji: "✏️",
        title: "Dave starts rewriting the greeting.",
        detail:
          "Each click is card/greeting.rewritten. debounce waits four quiet seconds and keeps only the latest sentence. Ignore him and the wait gives up.",
        primitive: "debounce",
        meters,
        phase: "rewriting",
        awaitingRewrite: true,
      }),
    );

    const committed = await step.waitForEvent("wait-for-the-last-draft", {
      event: greetingCommitted,
      timeout: "20s",
      match: "data.sessionId",
    });
    const greeting = committed?.data.draft ?? null;

    if (!greeting) {
      await step.realtime.publish(
        "no-greeting",
        channel.timeline,
        timelineEntry({
          id: "no-greeting",
          emoji: "🫥",
          title: "Dave never settled on a sentence.",
          detail:
            "The debounce window closed with nothing to commit. The card will have to use whatever the lawsuit left behind.",
          primitive: "debounce",
          meters,
          phase: "rewriting",
        }),
      );
    } else {
      const before = meters.cardProgress;
      const next = advance(meters, 1, 3);
      meters = await step.run("accept-the-greeting", () => next);
      await step.realtime.publish(
        "greeting-accepted",
        channel.timeline,
        timelineEntry({
          id: "greeting-accepted",
          emoji: "💌",
          title: "The card accepts the last draft.",
          detail: greeting,
          primitive: "debounce",
          meters,
          hoursDelta: 1,
          progressDelta: meters.cardProgress - before,
          phase: "rewriting",
          cardLine: `${greeting}\n\nLove, Dave`,
        }),
      );
    }

    // PRIMITIVE 6 — Throttle. Three reprints hit the shop at once. The
    // function spaces them out; this workflow does not wait for the line.
    await step.realtime.publish(
      "spam-reprints",
      channel.timeline,
      timelineEntry({
        id: "spam-reprints",
        emoji: "📨",
        title: `Dave orders ${PRINT_COPIES} reprints at once.`,
        detail:
          "The shop runs one reprint every ten seconds, a few a minute, and queues the rest. They will reach the printer one at a time, politely, while he pretends not to watch.",
        primitive: "throttle",
        meters,
        phase: "printing",
      }),
    );

    const printClock = await step.run("clock-the-print-shop", () => ({
      hoursWasted: meters.hoursWasted,
      sentAt: Date.now(),
    }));
    await step.sendEvent(
      "spam-the-print-shop",
      Array.from({ length: PRINT_COPIES }, (_, index) =>
        reprintRequested.create(
          { sessionId, copy: index + 1, total: PRINT_COPIES, ...printClock },
          { id: `reprint-${sessionId}-${index + 1}` },
        ),
      ),
    );

    // PRIMITIVE 8 — Concurrency key. Three errands, one stationery store.
    // The bakery is a different key and does not wait.
    const errands = [
      { store: "Quill & Panic", item: "stamps", emoji: "📮" },
      { store: "Quill & Panic", item: "glitter", emoji: "✨" },
      { store: "Quill & Panic", item: "an envelope", emoji: "✉️" },
      { store: "Bun & Alibi", item: "a bun", emoji: "🥖" },
    ];

    await step.realtime.publish(
      "plan-the-errands",
      channel.timeline,
      timelineEntry({
        id: "plan-the-errands",
        emoji: "🗺️",
        title: "Dave sends himself to the same store three times.",
        detail:
          "concurrency keeps one Dave inside Quill & Panic. Stamps, then glitter, then an envelope. Bun & Alibi is a different key, so the bun does not wait.",
        primitive: "concurrency",
        meters,
        phase: "errand",
      }),
    );

    const errandClock = await step.run("clock-the-errands", () => ({
      hoursWasted: meters.hoursWasted,
      sentAt: Date.now(),
    }));
    for (const errand of errands) {
      const slug = errand.item.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
      await step.sendEvent(
        `dispatch-${slug}`,
        errandRequested.create(
          { sessionId, ...errand, ...errandClock },
          { id: `errand-${sessionId}-${slug}` },
        ),
      );
      // A one-second gap, still a rush. The first Dave is already inside
      // before the next errand is even requested, so the store key is held.
      await step.sleep(`rush-${slug}`, 1000);
    }

    const beforeLot = meters.cardProgress;
    const afterLot = advance(meters, 4, 2);
    meters = await step.run("wait-in-the-parking-lot", () => afterLot);
    await step.realtime.publish(
      "parking-lot",
      channel.timeline,
      timelineEntry({
        id: "parking-lot",
        emoji: "🅿️",
        title: "Dave waits in the parking lot, which is also a kind of queue.",
        detail:
          "He gives the shops a few Dave-hours. One of him is allowed inside at a time. He can see himself through the window and refuses to wave.",
        primitive: "concurrency",
        meters,
        hoursDelta: 4,
        progressDelta: meters.cardProgress - beforeLot,
        phase: "errand",
      }),
    );
    await step.sleep("parking-lot-hours", sleepMs(6));

    // PRIMITIVE 9 — Fan-out. One announcement, three independent functions.
    const note = greeting ?? "a card that is mostly ink and confidence";
    await step.realtime.publish(
      "announce-the-card",
      channel.timeline,
      timelineEntry({
        id: "announce-the-card",
        emoji: "📣",
        title: "Dave announces the card.",
        detail:
          "One event, card/dave.announced. The group chat, the HOA newsletter, and Grandma's neighbor each have their own function, and none of them asked for this.",
        primitive: "fan-out",
        meters,
        phase: "announcing",
      }),
    );
    const announceClock = await step.run("clock-the-announcement", () => ({
      hoursWasted: meters.hoursWasted,
      sentAt: Date.now(),
    }));
    await step.sendEvent(
      "fan-out-the-announcement",
      cardAnnounced.create(
        { sessionId, note, ...announceClock },
        { id: `announce-${sessionId}` },
      ),
    );

    // PRIMITIVE 10 — Priority. Grandma's rank jumps Dave's 40th draft.
    const drafts = [
      { label: "Dave's 38th draft", rank: 20 },
      { label: "Dave's 39th draft", rank: 0 },
      { label: "Dave's 40th draft", rank: -80 },
      { label: "Grandma's request", rank: 600 },
    ];
    await step.realtime.publish(
      "open-the-draft-queue",
      channel.timeline,
      timelineEntry({
        id: "open-the-draft-queue",
        emoji: "📥",
        title: "Dave files three drafts, and then Grandma calls.",
        detail:
          "priority.run reads event.data.rank. Grandma is 600. The 40th draft is -80. One job runs at a time, so the order they start is the queue.",
        primitive: "priority",
        meters,
        phase: "queue",
      }),
    );
    const draftClock = await step.run("clock-the-draft-queue", () => ({
      hoursWasted: meters.hoursWasted,
      sentAt: Date.now(),
    }));
    await step.sendEvent(
      "file-the-drafts",
      drafts.map((draft) =>
        draftQueued.create(
          { sessionId, label: draft.label, rank: draft.rank, ...draftClock },
          {
            id: `draft-${sessionId}-${draft.label.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`,
          },
        ),
      ),
    );

    // PRIMITIVE 11 — Batching. Five ideas, a tray of three, then a timeout.
    const ideas = [
      "a second pumpkin",
      "the cat's paw print",
      "an apology to the pen",
      "glitter in the envelope",
      "a coupon for $3.50",
    ];
    await step.realtime.publish(
      "spill-the-ideas",
      channel.timeline,
      timelineEntry({
        id: "spill-the-ideas",
        emoji: "💡",
        title: "Dave has one more idea. Then four more.",
        detail:
          "batchEvents keeps them until there are 3, or until 4 seconds pass. The timeline will say how big each stack was.",
        primitive: "batch",
        meters,
        phase: "ideas",
      }),
    );
    const ideaClock = await step.run("clock-the-ideas", () => ({
      hoursWasted: meters.hoursWasted,
      sentAt: Date.now(),
    }));
    await step.sendEvent(
      "send-the-ideas",
      ideas.map((idea, index) =>
        ideaAdded.create(
          { sessionId, idea, ...ideaClock },
          { id: `idea-${sessionId}-${index + 1}` },
        ),
      ),
    );

    await step.sleep("let-the-queue-and-the-tray-settle", sleepMs(6));

    // PRIMITIVE 12 — Local fake critic, then an eval of that critic.
    // No model API. The same card always gets the same numbers.
    const critique = await step.run("local-art-critic", () => critiqueCard(greeting));
    const evaluation = await step.run("eval-the-critic", () => evaluateCritique(critique));
    const beforeCritic = meters.cardProgress;
    const afterCritic = advance(meters, 1, 2);
    meters = await step.run("survive-the-critique", () => afterCritic);

    await step.realtime.publish(
      "critic-speaks",
      channel.timeline,
      timelineEntry({
        id: "critic-speaks",
        emoji: "🧐",
        title: `The local fake critic says ${critique.verdict}.`,
        detail: `${LOCAL_MODEL}, no API key, no network. ${critique.comment}`,
        primitive: "eval",
        meters,
        hoursDelta: 1,
        progressDelta: meters.cardProgress - beforeCritic,
        phase: "critique",
      }),
    );
    await step.realtime.publish(
      "eval-scores-the-critic",
      channel.timeline,
      timelineEntry({
        id: "eval-scores-the-critic",
        emoji: evaluation.pass ? "🧪" : "📉",
        title: evaluation.pass
          ? `Eval of the critic: ${evaluation.passed}/${evaluation.total} checks passed.`
          : `Eval of the critic failed ${evaluation.total - evaluation.passed} check(s).`,
        detail: evaluation.checks
          .map((check) => `${check.ok ? "pass" : "fail"}: ${check.name}`)
          .join(". "),
        primitive: "eval",
        meters,
        phase: "critique",
      }),
    );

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

    const cardLine = greeting
      ? `${greeting}\n\nLove, Dave`
      : cardLineFor(lawsuit.outcome);

    // Days 1–5. create-card moderates, writes once, invokes the flaky
    // renderer, waits for approval, then schedules delivery. The image chaos
    // fails the first two calls with a 429.
    const shopClock = await step.run("clock-the-card-shop", () => ({
      hoursWasted: meters.hoursWasted,
      sentAt: Date.now(),
    }));
    const shopPrompt = event.data.grinch === true ? `${cardLine} grinch` : cardLine;
    let shopImage = "";
    let shopStatus: "scheduled" | "expired" | "" = "";
    try {
      const shop = await step.invoke("create-card", {
        function: createCard,
        data: {
          cardId: sessionId,
          prompt: shopPrompt,
          to: "grandma@the-porch.example",
          hoursWasted: shopClock.hoursWasted,
          sentAt: shopClock.sentAt,
          chaos: {
            image: { failTimes: 2, status: 429, retryAfterMs: 2000 },
          },
        },
      });
      shopImage = shop.image;
      shopStatus = shop.status;
    } catch (error) {
      const message = errorText(error);
      if (!message.includes("Rejected")) throw error;
      await step.realtime.publish(
        "the-card-shop-rejected-it",
        channel.timeline,
        timelineEntry({
          id: "the-card-shop-rejected-it",
          emoji: "🚫",
          title: "The card shop refused the prompt.",
          detail: `${message} notify-sender tells the sender once. The rest of the day already happened.`,
          primitive: "NonRetriableError",
          meters,
          phase: "failed",
          preserveCounters: true,
        }),
      );
    }

    await step.realtime.publish(
      "the-card-is-done",
      channel.timeline,
      timelineEntry({
        id: "the-card-is-done",
        emoji: "🎄",
        title:
          shopStatus === "expired"
            ? "The draft expired. The card was not sent."
            : shopStatus === "scheduled"
              ? "The card is dated. Dave is holding it."
              : "The card is finished.",
        detail:
          shopStatus === "expired"
            ? "Dave waited. Nobody approved. deliver never ran."
            : shopStatus === "scheduled"
              ? "The sender said yes. schedule-delivery is asleep until the delivery minute. Cancel the card before then and nothing is mailed."
              : "One card. A pile of Dave-hours. He is not going to talk about it, except he already wrote it down.",
        primitive: "step.run",
        meters,
        phase: "done",
        cardLine,
        imageUrl: shopImage || undefined,
        mailed: false,
        awaitingDelivery: shopStatus === "scheduled",
        seal: shopStatus === "scheduled" ? "dated" : shopStatus === "expired" ? "held" : undefined,
      }),
    );

    return {
      sessionId,
      outcome: lawsuit.outcome,
      hoursWasted: meters.hoursWasted,
      cardProgress: meters.cardProgress,
      cardLine,
      imageUrl: shopImage,
    };
  },
);

function errorText(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  const cause = error.cause instanceof Error ? error.cause.message : "";
  return `${error.message} ${cause}`.trim();
}
