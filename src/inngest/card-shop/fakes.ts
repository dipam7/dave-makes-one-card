import { cardChannel, timelineEntry, type PrimitiveName, type StoryPhase } from "@/inngest/channel";
import {
  chaosFailure,
  currentCardId,
  currentClock,
  nextCallNumber,
} from "@/inngest/card-shop/chaos";
import { inngest } from "@/inngest/client";
import { isSessionId } from "@/lib/session";
import { hoursAtPublish } from "@/inngest/story";

export type WriteCardInput = { prompt: string; cardId?: string; tone?: string; variant?: string };
export type CardText = { text: string; tokens: number; costUsd: number };

const USD_PER_TOKEN = 0.0001;

/**
 * Local stand-in for the course's `writeCard`. Same signature and the same
 * log line. The sentence is Dave's, not a stock holiday opener.
 * Sleep is shorter than the course's ~800ms so the card's own hour stays the pacing.
 */
export async function writeCard(input: WriteCardInput): Promise<CardText> {
  const cardId = input.cardId ?? currentCardId();
  const call = nextCallNumber("llm");
  await sleep(200);

  const failure = chaosFailure("llm", call);
  if (failure) {
    console.log(`[llm] writeCard ${cardId ?? "-"} failed ${failure.status} (call #${call})`);
    await note({
      id: `write-text-${call}`,
      emoji: "💸",
      title: `write-text failed before it could bill (call #${call}).`,
      detail: failure.error.message,
      primitive: failure.error.name === "RetryAfterError" ? "RetryAfterError" : "step.run",
      phase: "finishing",
    });
    throw failure.error;
  }

  const prompt = input.prompt.trim();
  const text = /^dear\b/i.test(prompt) ? prompt : `Dear Grandma, ${prompt}`;
  const tokens = Math.ceil(text.length / 4);
  const costUsd = Math.round(tokens * USD_PER_TOKEN * 1000) / 1000;
  console.log(`[llm] writeCard ${cardId ?? "-"} billed $${costUsd.toFixed(3)} (call #${call})`);
  await note({
    id: "write-text",
    emoji: "✒️",
    title: `write-text billed the model once (call #${call}).`,
    detail: `[llm] writeCard ${cardId ?? "-"} billed $${costUsd.toFixed(3)} (call #${call}). The image step can fail after this and the sentence stays put.`,
    primitive: "step.run",
    phase: "finishing",
  });
  return { text, tokens, costUsd };
}

/**
 * Local stand-in for the course's `renderImage`. Same `{ text }` in and
 * `{ url }` out. The course returns an example.com URL. We return a keyless
 * SVG data URL so the finished card can show the drawing.
 *
 * The course fake also rate-limits with a token bucket (`IMAGE_RATE`, default
 * 5/10s). That bucket is a later-day demo. This copy only fails when the
 * run's chaos spec says so, which is how days 1 and 3 script the flaky API.
 */
export async function renderImage(input: { text: string }): Promise<{ url: string }> {
  const cardId = currentCardId();
  const call = nextCallNumber("image");
  const label = `[image] renderImage ${cardId ?? "-"}`;
  await sleep(200);

  const failure = chaosFailure("image", call);
  if (failure) {
    console.log(`${label} failed ${failure.status} (call #${call})`);
    const rateLimited = failure.status === 429;
    await note({
      id: `render-image-${call}`,
      emoji: rateLimited ? "⏳" : "🖼️",
      title: rateLimited
        ? `The image API rate-limited the card (call #${call}).`
        : `The image API failed the card (call #${call}).`,
      detail: rateLimited
        ? `RetryAfterError: ${failure.error.message}. write-text already finished, so this retry does not bill the model again. The renderer has its own retry budget.`
        : `${failure.error.message}. write-text is already saved.`,
      primitive: rateLimited ? "RetryAfterError" : "step.run",
      phase: "printing",
    });
    throw failure.error;
  }

  const url = cardSvg(input.text);
  console.log(`${label} rendered (call #${call})`);
  await note({
    id: "render-image",
    emoji: "🖼️",
    title: `The image API drew the card (call #${call}).`,
    detail: `${label} rendered (call #${call}). The first calls failed on purpose. This one stuck, and the sentence from write-text is the one on the card.`,
    primitive: "step.run",
    phase: "printing",
    imageUrl: url,
  });
  return { url };
}

/** Course `checkPrompt`: rejects anything that mentions the Grinch. Never throws. */
export function checkPrompt(prompt: string): { ok: true } | { ok: false; reason: string } {
  const cardId = currentCardId() ?? "-";
  if (prompt.toLowerCase().includes("grinch")) {
    console.log(`[moderation] checkPrompt ${cardId} rejected`);
    return { ok: false, reason: "prompt mentions the Grinch" };
  }
  console.log(`[moderation] checkPrompt ${cardId} ok`);
  return { ok: true };
}

export async function sendCard(input: {
  to: string;
  cardId: string;
}): Promise<{ deliveredAt: string }> {
  const call = nextCallNumber("mail");
  const failure = chaosFailure("mail", call);
  if (failure) {
    console.log(`[mail] sendCard ${input.cardId} failed ${failure.status} (call #${call})`);
    throw failure.error;
  }
  const deliveredAt = new Date().toISOString();
  console.log(`[mail] sendCard ${input.cardId} delivered to ${input.to} (call #${call})`);
  await note({
    id: "deliver",
    emoji: "📬",
    title: "deliver handed the card to the porch.",
    detail: `[mail] sendCard ${input.cardId} delivered to ${input.to} (call #${call}).`,
    primitive: "step.run",
    phase: "finishing",
  });
  return { deliveredAt };
}

/**
 * Day 2 `onFailure` handler. One notice, not one per retry.
 * `onFailure` runs as its own function, so the chaos middleware's card id is
 * not in scope. The caller passes the original card id and clock.
 */
export async function notifySender(
  cardId: string,
  reason: string,
  clock?: { hoursWasted?: number; sentAt?: number },
): Promise<void> {
  console.log(`[mail] notifySender ${cardId} ${reason}`);
  await note({
    cardId,
    clock: {
      hoursWasted: clock?.hoursWasted ?? 0,
      sentAt: clock?.sentAt ?? 0,
    },
    id: "notify-sender",
    emoji: "📣",
    title: "notify-sender told the sender once.",
    detail: reason,
    primitive: "onFailure",
    phase: "failed",
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function note(input: {
  id: string;
  emoji: string;
  title: string;
  detail: string;
  primitive: PrimitiveName;
  phase: StoryPhase;
  imageUrl?: string;
  cardId?: string;
  clock?: { hoursWasted: number; sentAt: number };
}): Promise<void> {
  const cardId = input.cardId ?? currentCardId();
  // Lane bursts use short card ids (a1, b1). Those are not timeline sessions.
  if (!cardId || !isSessionId(cardId)) return;
  const clock = input.clock ?? currentClock();
  try {
    await inngest.realtime.publish(
      cardChannel({ sessionId: cardId }).timeline,
      timelineEntry({
        id: input.id,
        emoji: input.emoji,
        title: input.title,
        detail: input.detail,
        primitive: input.primitive,
        meters: {
          hoursWasted: hoursAtPublish(clock.hoursWasted, clock.sentAt),
          cardProgress: 0,
        },
        phase: input.phase,
        preserveCounters: true,
        imageUrl: input.imageUrl,
      }),
    );
  } catch (error) {
    console.error("[timeline] card shop publish failed", error);
  }
}

function cardSvg(text: string): string {
  const lines = wrap(escapeXml(text), 32).slice(0, 5);
  const tspans = lines
    .map((line, index) => `<tspan x="28" dy="${index === 0 ? 0 : 22}">${line}</tspan>`)
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
  <rect width="640" height="400" fill="#e7d3b0"/>
  <rect x="28" y="24" width="584" height="352" rx="8" fill="#fffaf3" stroke="#8d2e2e" stroke-width="6"/>
  <path d="M48 300c40-36 28 20 78-8 18-10 22 16 48 4" fill="none" stroke="#1d4e68" stroke-width="6" stroke-linecap="round"/>
  <circle cx="176" cy="292" r="7" fill="#1d4e68"/>
  <path d="M70 250c18 28 8 36-6 52" fill="none" stroke="#3d6b8c" stroke-width="5" stroke-linecap="round"/>
  <circle cx="520" cy="300" r="36" fill="#8d2e2e"/>
  <circle cx="508" cy="288" r="8" fill="#c45555"/>
  <text x="520" y="306" text-anchor="middle" font-family="Georgia, serif" font-size="13" fill="#f8e7c8">DAVE</text>
  <text x="28" y="78" font-family="Georgia, serif" font-size="22" fill="#241910">${tspans}</text>
  <text x="28" y="250" font-family="Georgia, serif" font-size="16" fill="#6b5c4a">Love, Dave</text>
</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function escapeXml(value: string): string {
  return value.replace(/[&<>]/g, (char) => {
    if (char === "&") return "&amp;";
    if (char === "<") return "&lt;";
    return "&gt;";
  });
}

function wrap(value: string, width: number): string[] {
  const words = value.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > width && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.length > 0 ? lines : [""];
}
