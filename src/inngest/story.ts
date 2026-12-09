import { eventType, invoke } from "inngest";
import { z } from "zod";

/**
 * Story time is compressed. One Dave-hour is two real seconds, which is the
 * top of the "about 1–2 real seconds" range, via step.sleep.
 * Durable sleeps shorter than one second are rounded up by Inngest, so every
 * beat is at least one real second.
 *
 * The jury is the exception: step.waitForEvent uses a real two-minute timeout.
 */
export const DAVE_HOUR_MS = 2000;

export function sleepMs(hours: number): number {
  return Math.round(hours * DAVE_HOUR_MS);
}

/**
 * Side-quest functions run after the card workflow has already burned hours.
 * They carry the narrative hour from when the work was handed off, plus the
 * Dave-hours that pass before the function actually publishes.
 */
export function hoursAtPublish(hoursWasted: number, sentAt: number): number {
  const base = Number.isFinite(hoursWasted) && hoursWasted >= 0 ? Math.round(hoursWasted) : 0;
  if (!Number.isFinite(sentAt) || sentAt <= 0) return base;
  const elapsedMs = Date.now() - sentAt;
  if (elapsedMs < 0 || elapsedMs > 30 * 60 * 1000) return base;
  return base + Math.round(elapsedMs / DAVE_HOUR_MS);
}

export function sideQuestMeters(clock: { hoursWasted: number; sentAt: number }) {
  return {
    hoursWasted: hoursAtPublish(clock.hoursWasted, clock.sentAt),
    cardProgress: 0,
  };
}

export const daveStarted = eventType("card/dave.started", {
  schema: z.object({
    sessionId: z.string().min(1),
    sabotage: z.boolean().optional(),
    grinch: z.boolean().optional(),
  }),
});

export const juryReturned = eventType("court/jury.returned", {
  schema: z.object({
    sessionId: z.string().min(1),
    verdict: z.enum(["dave-wins", "pen-co-wins"]),
  }),
});

export const walkedOut = eventType("portrait/dave.walked-out", {
  schema: z.object({
    sessionId: z.string().min(1),
  }),
});

export const portraitInput = z.object({
  sessionId: z.string().min(1),
  hoursWasted: z.number(),
  cardProgress: z.number(),
});

export const portraitTrigger = invoke(portraitInput);

const handedOff = {
  hoursWasted: z.number().nonnegative(),
  sentAt: z.number().positive(),
};

export const reprintRequested = eventType("print/reprint.requested", {
  schema: z.object({
    sessionId: z.string().min(1),
    copy: z.number().int().positive(),
    total: z.number().int().positive(),
    ...handedOff,
  }),
});

export const greetingRewritten = eventType("card/greeting.rewritten", {
  schema: z.object({
    sessionId: z.string().min(1),
    draft: z.string().min(1),
    ...handedOff,
  }),
});

export const greetingCommitted = eventType("card/greeting.committed", {
  schema: z.object({
    sessionId: z.string().min(1),
    draft: z.string().min(1),
  }),
});

export const cardAnnounced = eventType("card/dave.announced", {
  schema: z.object({
    sessionId: z.string().min(1),
    note: z.string().min(1),
    ...handedOff,
  }),
});

export const draftQueued = eventType("card/draft.queued", {
  schema: z.object({
    sessionId: z.string().min(1),
    label: z.string().min(1),
    rank: z.number().int().min(-600).max(600),
    ...handedOff,
  }),
});

export const ideaAdded = eventType("card/idea.added", {
  schema: z.object({
    sessionId: z.string().min(1),
    idea: z.string().min(1),
    ...handedOff,
  }),
});

export const errandRequested = eventType("errand/store.visited", {
  schema: z.object({
    sessionId: z.string().min(1),
    store: z.string().min(1),
    item: z.string().min(1),
    emoji: z.string().min(1),
    ...handedOff,
  }),
});

/** Five Dave-hours in the chair. Two real seconds each, so ten real seconds. */
export const PORTRAIT_HOURS = 5;

/** Four starts per 40 seconds, smoothed. That is a few reprint jobs a minute. */
export const PRINT_COPIES = 3;

export const lawsuitInput = z.object({
  sessionId: z.string().min(1),
  hoursWasted: z.number(),
  cardProgress: z.number(),
});

/** Invoke trigger so step.invoke() passes a typed complaint into the lawsuit. */
export const lawsuitTrigger = invoke(lawsuitInput);

export type LawsuitOutcome = "dave-wins" | "pen-co-wins" | "mistrial";

export type LawsuitResult = {
  outcome: LawsuitOutcome;
  headline: string;
  award: string;
  hoursWasted: number;
  cardProgress: number;
};

export function cardLineFor(outcome: LawsuitOutcome): string {
  switch (outcome) {
    case "dave-wins":
      return "Dear Grandma,\n\nI won $3.50 from a pen company. The card is real. The victory is mostly symbolic.\n\nLove, Dave";
    case "pen-co-wins":
      return "Dear Grandma,\n\nThe pen won. I am writing this in pencil out of respect for the court.\n\nLove, Dave";
    case "mistrial":
      return "Dear Grandma,\n\nThe jury never came back. I finished the card anyway, which is more than I can say for the trial.\n\nLove, Dave";
  }
}

export type Quest = {
  id: string;
  emoji: string;
  hours: number;
  progress: number;
  announce: string;
  announceDetail: string;
  title: string;
  detail: string;
};

export const SIDE_QUESTS: Quest[] = [
  {
    id: "find-a-pen",
    emoji: "🖊️",
    hours: 2,
    progress: 4,
    announce: "Dave goes looking for a pen.",
    announceDetail:
      "He checks the couch, the fridge, and a pair of shoes that are not his. This is a durable step, so a retry will not make him search the fridge twice.",
    title: "The pen was in a shoe. The shoe was in the fridge.",
    detail:
      "Dave does not ask questions. The pen is dry-ish. He takes it anyway, because a quest has to start somewhere.",
  },
  {
    id: "perfect-shade-of-red",
    emoji: "🔴",
    hours: 3,
    progress: 2,
    announce: "Dave must choose the perfect shade of red.",
    announceDetail:
      "Crimson is too confident. Scarlet has a podcast. He is prepared to lose the afternoon on this.",
    title: "Fourteen reds are rejected for being emotionally unavailable.",
    detail:
      'He settles on a red he describes, out loud, as "sorry." The card is still mostly blank. The red is perfect.',
  },
  {
    id: "history-of-greeting-cards",
    emoji: "🔍",
    hours: 4,
    progress: 1,
    announce: "Dave googles “history of greeting cards.”",
    announceDetail:
      "He tells himself it is research. The first link is about the Victorians. He will be gone for four Dave-hours.",
    title: "Dave now knows who invented the envelope.",
    detail:
      "He has forgotten who the card is for. The tab is still open. It will remain open until the heat death of the router.",
  },
  {
    id: "reorganize-the-pen-drawer",
    emoji: "🗄️",
    hours: 2,
    progress: 0,
    announce: "Dave reorganizes the pen drawer.",
    announceDetail:
      "Alphabetical felt wrong, so he is sorting by ink smell. Card progress is not invited.",
    title: "The drawer is alphabetical by ink smell.",
    detail:
      "None of this helps the card. The drawer, however, has never been more frightened of him.",
  },
  {
    id: "consult-the-cat",
    emoji: "🐈",
    hours: 2,
    progress: 1,
    announce: "Dave asks the cat for composition notes.",
    announceDetail:
      "The cat has never finished a card either, which Dave reads as integrity.",
    title: "The cat sits on the card.",
    detail:
      "Dave interprets this as a note about negative space. The cat interprets Dave as furniture.",
  },
  {
    id: "drive-for-a-stamp",
    emoji: "🚗",
    hours: 3,
    progress: 0,
    announce: "Dave drives to the store for one stamp.",
    announceDetail:
      "One stamp. That is the whole errand. He repeats it so the car understands.",
    title: "He returns with a pumpkin and no stamp.",
    detail:
      'The stamp aisle was "too loud." The pumpkin was a holiday impulse. He also bought a second pen he does not trust.',
  },
  {
    id: "calligraphy-video",
    emoji: "📺",
    hours: 3,
    progress: 0,
    announce: "Dave watches a video about calligraphy.",
    announceDetail:
      "It is forty minutes long. He watches it twice, then the comments, then a video about a man who makes his own ink from walnut husks.",
    title: "Dave emerges from calligraphy worse than he went in.",
    detail:
      "His handwriting has acquired confidence and lost legibility. He considers this growth.",
  },
  {
    id: "write-it-in-his-head",
    emoji: "🧠",
    hours: 2,
    progress: 1,
    announce: "Dave writes the card in his head, where it is perfect.",
    announceDetail:
      "On paper it would become ordinary. He protects the sentence by refusing to write it down.",
    title: "The perfect sentence stays in his head, on purpose.",
    detail:
      "He is very proud of it. Grandma will never read it. This is, he explains, an artistic choice.",
  },
];

export const LAWSUIT_BEATS: Quest[] = [
  {
    id: "hire-a-lawyer",
    emoji: "👔",
    hours: 2,
    progress: 0,
    announce: "Dave hires a lawyer.",
    announceDetail:
      "The lawyer only takes stationery cases and is paid in compliments. He accepts the retainer, which is Dave saying “you have a commanding way with paper.”",
    title: "Counsel has been retained, regrettably.",
    detail:
      "The engagement letter is a napkin. The napkin is now privileged. Dave is told not to talk to the pen.",
  },
  {
    id: "file-the-complaint",
    emoji: "📄",
    hours: 2,
    progress: 0,
    announce: "Dave files the complaint.",
    announceDetail:
      "The caption is Dave v. Pen Co. The prayer for relief is $3.50 and a public apology from the ink.",
    title: "The complaint alleges the pen became a liquid on purpose.",
    detail:
      "Count I is Negligent Dripping. Count II is Intentional Dripping. Count III is the cat, who is not a party and did not ask to be mentioned.",
  },
  {
    id: "discovery",
    emoji: "🔦",
    hours: 3,
    progress: 0,
    announce: "Discovery begins. Nobody is ready.",
    announceDetail:
      "Both sides request every document either of them has ever thought about. Dave produces the refrigerator shoe.",
    title: "The manual says not to hold the pen upside down.",
    detail:
      "Dave had held it upside down for science. The science was “what if gravity, but ink.” The lawyer stops taking notes and starts taking deep breaths.",
  },
  {
    id: "courtroom-sketch",
    emoji: "🎨",
    hours: 2,
    progress: 0,
    announce: "Dave insists on a dramatic courtroom sketch.",
    announceDetail:
      "The official artist is on lunch. Dave volunteers, which the judge mistakes for a plea.",
    title: "The judge is depicted as a fountain pen. The bailiff is a stapler.",
    detail:
      "The sketch is entered into evidence and immediately regretted by everyone, including the stapler. It will not help the card. It will be framed.",
  },
];

export const FINISH_QUESTS: Quest[] = [
  {
    id: "remember-grandmas-name",
    emoji: "👵",
    hours: 1,
    progress: 18,
    announce: "The lawsuit is over. Dave remembers there was a card.",
    announceDetail:
      "He stares at the ceiling until Grandma's name arrives, like a bus he has been pretending not to wait for.",
    title: "Dave remembers the card is for Grandma.",
    detail:
      "He writes her name, then checks it, then writes it again larger, in case the first one was shy.",
  },
  {
    id: "write-one-sentence",
    emoji: "✍️",
    hours: 2,
    progress: 30,
    announce: "Dave attempts one sentence.",
    announceDetail:
      "The sentence in his head has escaped. He will have to use a lesser sentence, like a person.",
    title: "Dave writes one sentence and immediately apologizes to it.",
    detail:
      "It is not the perfect sentence. It is a sentence that exists on paper, which is a kind of miracle he refuses to acknowledge.",
  },
  {
    id: "address-the-envelope",
    emoji: "✉️",
    hours: 1,
    progress: 25,
    announce: "Dave addresses the envelope.",
    announceDetail:
      "He still does not have a stamp. He writes the address very carefully so the lack of a stamp feels like a choice.",
    title: "The envelope says “Grandma, probably.”",
    detail:
      "The rest of the address is correct. The “probably” is in pencil, so it can be denied later.",
  },
  {
    id: "sign-the-card",
    emoji: "✅",
    hours: 2,
    progress: 25,
    announce: "Dave signs with the other pen, and watches it the entire time.",
    announceDetail:
      "This pen has been briefed on what happened to the last pen. It seems cooperative. He does not break eye contact.",
    title: "Dave signs the card. Somehow this is the part that finishes it.",
    detail:
      "One holiday card. A lawsuit. A pumpkin. He puts it in the envelope before he can improve it.",
  },
];
