"use client";

import type { TimelineEntry } from "@/inngest/channel";

const FRAMES = [
  {
    src: "/art/dave-pen-lawsuit.jpg",
    title: "Exploding pen",
    caption: "The pen leaks. Dave sues.",
  },
  {
    src: "/art/dave-jury-courtroom.jpg",
    title: "Holiday jury",
    caption: "Twelve jurors. One ballpoint.",
  },
  {
    src: "/art/dave-oil-portrait.jpg",
    title: "Five-hour portrait",
    caption: "The eye finishes. Dave may not.",
  },
  {
    src: "/art/dave-finished-card.jpg",
    title: "Finished card",
    caption: "A keepsake, if the porch agrees.",
  },
] as const;

export const PRIMITIVES = [
  { day: 1, label: "Durable steps" },
  { day: 2, label: "Fail fast" },
  { day: 3, label: "Invoke" },
  { day: 4, label: "Wait for event" },
  { day: 5, label: "Sleep & cancel" },
  { day: 6, label: "Concurrency keys" },
  { day: 7, label: "Throttling" },
  { day: 8, label: "Debounce" },
  { day: 9, label: "Fan-out" },
  { day: 10, label: "Priority" },
  { day: 11, label: "Batching" },
  { day: 12, label: "Agent Evals" },
] as const;

export type StoryChapter = "pen" | "jury" | "portrait" | "card";

const CHAPTER: Record<
  StoryChapter,
  { src: string; title: string; caption: string }
> = {
  pen: {
    src: "/art/dave-pen-lawsuit.jpg",
    title: "The pen, then the lawsuit",
    caption: "Dave only wanted a sentence. The pen had other plans.",
  },
  jury: {
    src: "/art/dave-jury-courtroom.jpg",
    title: "The jury is deliberating",
    caption: "A ballpoint is on trial. Nobody brought snacks.",
  },
  portrait: {
    src: "/art/dave-oil-portrait.jpg",
    title: "Five hours in the chair",
    caption: "The painter is patient. The hourglass is not.",
  },
  card: {
    src: "/art/dave-finished-card.jpg",
    title: "The keepsake",
    caption: "Deckled edges, a robin, and a seal that means it.",
  },
};

export function StoryStrip() {
  return (
    <ol className="story-strip" aria-label="The four chapters of Dave's card">
      {FRAMES.map((frame, index) => (
        <li key={frame.src}>
          <figure className="story-frame">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={frame.src} alt="" width={1280} height={720} />
            <figcaption>
              <span>{index + 1}</span>
              <strong>{frame.title}</strong>
              <em>{frame.caption}</em>
            </figcaption>
          </figure>
        </li>
      ))}
    </ol>
  );
}

export function PrimitiveStrip({ lit }: { lit: ReadonlySet<number> }) {
  return (
    <ol className="primitive-strip" aria-label="All 12 workflow primitives">
      {PRIMITIVES.map((item) => (
        <li key={item.day} className={lit.has(item.day) ? "lit" : undefined}>
          <span>D{item.day}</span>
          <strong>{item.label}</strong>
        </li>
      ))}
    </ol>
  );
}

export function StoryStage({
  chapter,
  seal,
}: {
  chapter: StoryChapter;
  seal: string | null;
}) {
  const frame = CHAPTER[chapter];
  return (
    <figure className={chapter === "card" ? "story-stage keepsake" : "story-stage"} data-story-chapter={chapter}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={frame.src} alt={frame.title} width={1280} height={720} />
      {seal ? <span className="keepsake-seal">{seal}</span> : null}
      <figcaption>
        <strong>{frame.title}</strong>
        <span>{frame.caption}</span>
      </figcaption>
    </figure>
  );
}

export function storyChapter(input: {
  phase: TimelineEntry["phase"] | undefined;
  seal: TimelineEntry["seal"];
  mailed: boolean;
  awaitingJury: boolean;
  awaitingWalkout: boolean;
  awaitingApproval: boolean;
  holdingForDelivery: boolean;
  imageUrl: string;
}): StoryChapter {
  if (
    input.seal === "sent" ||
    input.seal === "void" ||
    input.seal === "dated" ||
    input.seal === "held" ||
    input.mailed ||
    input.awaitingApproval ||
    input.holdingForDelivery ||
    input.imageUrl
  ) {
    return "card";
  }
  if (input.awaitingWalkout || input.phase === "sitting") return "portrait";
  if (
    input.awaitingJury ||
    input.phase === "awaiting-jury" ||
    input.phase === "verdict" ||
    input.phase === "suing"
  ) {
    return "jury";
  }
  return "pen";
}

export function keepsakeSeal(input: {
  seal: TimelineEntry["seal"];
  mailed: boolean;
  awaitingApproval: boolean;
  holdingForDelivery: boolean;
}): string | null {
  if (input.seal === "void") return "VOID";
  if (input.seal === "sent" || input.mailed) return "SENT";
  if (input.seal === "dated" || input.holdingForDelivery) return "APPROVED";
  if (input.awaitingApproval || input.seal === "held") return "DRAFT READY";
  return null;
}

export function litPrimitives(input: {
  entries: TimelineEntry[];
  lanesDone: boolean;
  inkDone: boolean;
  typingDone: boolean;
  bulkDone: boolean;
  priorityDone: boolean;
  opensDone: boolean;
  toneDone: boolean;
}): Set<number> {
  const lit = new Set<number>();
  const primitives = new Set(input.entries.map((entry) => entry.primitive));
  if (primitives.has("step.run") || input.entries.length > 0) lit.add(1);
  if (
    primitives.has("NonRetriableError") ||
    primitives.has("onFailure") ||
    primitives.has("RetryAfterError") ||
    input.entries.some((entry) => entry.title.includes("refused"))
  ) {
    lit.add(2);
  }
  if (primitives.has("step.invoke")) lit.add(3);
  if (primitives.has("step.waitForEvent")) lit.add(4);
  if (primitives.has("step.sleep") || primitives.has("cancelOn")) lit.add(5);
  if (input.lanesDone) lit.add(6);
  if (input.inkDone) lit.add(7);
  if (input.typingDone) lit.add(8);
  if (input.bulkDone) lit.add(9);
  if (input.priorityDone) lit.add(10);
  if (input.opensDone) lit.add(11);
  if (input.toneDone) lit.add(12);
  return lit;
}

export function LaneChart({ mailed, rank }: { mailed: string[]; rank: number }) {
  const neighbor = mailed.filter((id) => id.startsWith("a"));
  return (
    <div className="lane-chart">
      <div className="lane-track">
        <p>Neighbor, 20 cards</p>
        <ol>
          {Array.from({ length: 20 }, (_, index) => {
            const id = `a${index + 1}`;
            return (
              <li key={id} className={neighbor.includes(id) ? "mailed" : undefined} title={id}>
                {index + 1}
              </li>
            );
          })}
        </ol>
      </div>
      <div className="lane-track grandma">
        <p>Grandma</p>
        <ol>
          <li className={mailed.includes("b1") ? "mailed" : undefined}>b1</li>
        </ol>
        {rank > 0 ? <span className="rank-pill">#{rank}</span> : null}
      </div>
    </div>
  );
}

export function InkGauge({
  rendered,
  limited,
  delivered,
}: {
  rendered: number;
  limited: number;
  delivered: number;
}) {
  const total = Math.max(15, rendered + limited);
  const drawnPct = Math.min(100, (rendered / total) * 100);
  const limitedPct = Math.min(100 - drawnPct, (limited / total) * 100);
  return (
    <div className="ink-gauge">
      <div className="gauge-face" style={{ ["--drawn" as string]: `${Math.min(100, (rendered / 15) * 100)}%` }}>
        <strong>{rendered}</strong>
        <span>drawn</span>
      </div>
      <div className="stack-bar" aria-hidden="true">
        <span className="drawn" style={{ width: `${drawnPct}%` }} />
        <span className="limited" style={{ width: `${limitedPct}%` }} />
      </div>
      <p>
        {delivered} delivered. {limited} bounced with a 429.
      </p>
    </div>
  );
}

export function TypingChart({
  bills,
  scenario,
}: {
  bills: number;
  scenario: string | null;
}) {
  const quiet = scenario === "typing-burst" || scenario === "two-cards";
  const typed = bills === 0 ? 0 : quiet ? 8 : Math.min(8, bills);
  return (
    <div className="typing-chart">
      <ol className="key-dots" aria-label="Keystrokes">
        {Array.from({ length: 8 }, (_, index) => (
          <li key={index} className={index < typed ? "on" : undefined} />
        ))}
      </ol>
      <div className="quiet-bar" aria-hidden="true">
        <span style={{ width: quiet && bills > 0 ? "100%" : "0%" }} />
      </div>
      <p>
        {scenario
          ? `${quiet ? "3s quiet window" : "No quiet window"} · ${bills} ${bills === 1 ? "bill" : "bills"}`
          : "Eight keystrokes, then the quiet window."}
      </p>
    </div>
  );
}

export function EnvelopeGrid({ counts }: { counts: Map<string, number> }) {
  return (
    <ol className="envelope-grid" aria-label="Fifty envelopes">
      {Array.from({ length: 50 }, (_, index) => {
        const friend = `friend${index + 1}@example.com`;
        const times = counts.get(friend) ?? 0;
        const state = times > 1 ? "twice" : times === 1 ? "sent" : "";
        return (
          <li key={friend} className={state} title={`${friend} × ${times}`}>
            {index + 1}
          </li>
        );
      })}
    </ol>
  );
}

export function QueueStrip({ order }: { order: string[] }) {
  return (
    <ol className="queue-strip" aria-label="Delivery order">
      {order.map((id, index) => {
        const vip = id === "p1" || id === "p2";
        return (
          <li key={`${id}-${index}`} className={vip ? "vip" : undefined}>
            <span>{id}</span>
            <em>#{index + 1}</em>
          </li>
        );
      })}
    </ol>
  );
}

export function BatchMeter({ writes, rows }: { writes: number; rows: number }) {
  const baseline = 120;
  const saved = writes > 0 && rows >= 120 ? Math.round(((baseline - writes) / baseline) * 100) : 0;
  const width = Math.min(100, (writes / baseline) * 100);
  return (
    <div className="batch-meter">
      <div className="batch-compare">
        <p>
          <span>120 single bills</span>
          <i style={{ width: "100%" }} />
        </p>
        <p>
          <span>{writes || 0} writes so far</span>
          <i className="saved" style={{ width: `${width}%` }} />
        </p>
      </div>
      {saved > 0 ? <strong className="savings">{saved}% fewer writes</strong> : null}
      <ol className="bundle-row" aria-label="Warehouse writes">
        {Array.from({ length: Math.min(writes, 24) }, (_, index) => (
          <li key={index}>{writes <= 24 ? "5" : "1"}</li>
        ))}
      </ol>
    </div>
  );
}

export function LoveChart({
  classicPct,
  warmPct,
}: {
  classicPct: number;
  warmPct: number;
}) {
  return (
    <div className="love-chart" data-love-chart="1">
      <div>
        <span>Classic</span>
        <i>
          <b style={{ width: `${classicPct}%` }} />
        </i>
        <strong>{classicPct}%</strong>
      </div>
      <div>
        <span>Warm</span>
        <i>
          <b style={{ width: `${warmPct}%` }} />
        </i>
        <strong>{warmPct}%</strong>
      </div>
    </div>
  );
}

export function ReactionGrid({
  cards,
}: {
  cards: { cardId: string; variant: "classic" | "warm"; reaction: "loved" | "meh" | "quiet" | null }[];
}) {
  return (
    <ol className="reaction-grid" aria-label="Forty card reactions">
      {cards.map((card) => (
        <li key={card.cardId} className={card.reaction ?? "waiting"}>
          <span>{card.cardId}</span>
          <em>{card.variant}</em>
          <strong>
            {card.reaction === "loved" ? "loved" : card.reaction === "meh" ? "shrugged" : "…"}
          </strong>
        </li>
      ))}
    </ol>
  );
}
