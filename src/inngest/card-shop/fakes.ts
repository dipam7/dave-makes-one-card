import { cardChannel, timelineEntry, type PrimitiveName, type StoryPhase } from "@/inngest/channel";
import {
  chaosFailure,
  currentCardId,
  currentClock,
  currentAttempt,
  currentFnId,
  currentSessionId,
  nextCallNumber,
} from "@/inngest/card-shop/chaos";
import { ProviderError } from "@/inngest/card-shop/errors";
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
 * Day 7 ports their token bucket (`IMAGE_RATE`, default `5/10s`: burst of 5,
 * then one call every 2 seconds). It runs only inside `render-card-image` and
 * `render-card-image-before`. Day 6's lanes call `renderImage` from other
 * functions, so they stay unlimited, which is their `IMAGE_RATE=off`.
 * Days 1 and 3 still fail from the chaos spec after the bucket allows the call.
 *
 * The bucket lives in this process. Inngest's throttle is shared across
 * Vercel instances; this Map is not. See the comment on `takeRateSlot`.
 */
export async function renderImage(input: { text: string }): Promise<{ url: string }> {
  const cardId = currentCardId();
  const call = nextCallNumber("image");
  const label = `[image] renderImage ${cardId ?? "-"}`;

  if (usesImageBucket()) {
    const msUntilFree = takeRateSlot(Date.now());
    if (msUntilFree > 0) {
      console.log(`${label} rate limited, free in ${msUntilFree} ms (call #${call})`);
      await publishRateLimit(cardId, call, msUntilFree, currentFnId() === "render-card-image-before");
      throw new ProviderError(429, msUntilFree);
    }
  }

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
  if (usesImageBucket() && currentSessionId()) {
    const unthrottled = currentFnId() === "render-card-image-before";
    await publishSession(currentSessionId(), {
      id: `rate-render-${cardId ?? call}`,
      emoji: "🖼️",
      title: `The ink desk drew ${cardId ?? "a card"}.`,
      detail: unthrottled
        ? `${label} rendered (call #${call}). No throttle, so this render started with the rush.`
        : `${label} rendered (call #${call}). Throttle let this one start under the desk's limit.`,
      primitive: unthrottled ? "step.invoke" : "throttle",
      phase: "printing",
    });
  }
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

const LOVE_RATE: Record<string, number> = { warm: 0.7, classic: 0.4 };

/** FNV-1a, from the course's `packages/shared/src/fakes/seed.ts`. */
function hashString(input: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** mulberry32, from the course's `packages/shared/src/fakes/seed.ts`. */
function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Day 12, from `packages/shared/src/fakes/reactions.ts`.
 * Same card and variant always get the same answer. Warm is loved about
 * 70% of the time, classic about 40%.
 */
export function simulateReaction(cardId: string, variant: string): boolean {
  const loved = seededRandom(hashString(`${cardId}:${variant}`))() < (LOVE_RATE[variant] ?? 0.5);
  console.log(`[reactions] simulateReaction ${cardId} ${variant} ${loved ? "loved" : "meh"}`);
  return loved;
}

const warehouseCalls = new Map<string, number>();

/**
 * Local stand-in for the course's `insertRows`. Same log line: one billed
 * write per call, whatever the row count. The counter is the call number in
 * that log. It is process-local, like the image bucket.
 */
export async function insertRows(table: string, rows: object[]): Promise<{ inserted: number }> {
  const call = (warehouseCalls.get(table) ?? 0) + 1;
  warehouseCalls.set(table, call);
  await sleep(200);
  const count = rows.length === 1 ? "1 row" : `${rows.length} rows`;
  console.log(`[warehouse] insertRows ${table} ${count}, billed 1 write (call #${call})`);
  return { inserted: rows.length };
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

function usesImageBucket(): boolean {
  const fn = currentFnId();
  return fn === "render-card-image" || fn === "render-card-image-before";
}

// IMAGE_RATE is "<calls>/<seconds>s" (default "5/10s") or "off".
function rateLimit(): { calls: number; periodMs: number } | null {
  const raw = process.env.IMAGE_RATE ?? "5/10s";
  if (raw === "off") return null;
  const match = /^(\d+)\/(\d+)s$/.exec(raw);
  if (!match) throw new Error(`IMAGE_RATE must look like "5/10s" or "off", got "${raw}"`);
  return { calls: Number(match[1]), periodMs: Number(match[2]) * 1000 };
}

// A token bucket, like most real providers: `calls` tokens to start, one back every
// periodMs / calls. So "5/10s" allows a burst of 5, then one call every 2 s.
//
// This Map is process-local. On Vercel each isolate has its own bucket, so an
// unthrottled burst can miss the 429 if the calls land on different instances.
// Sharing it would need a store (Redis, Blob, or similar). That is a new
// service, so it is not added. Inngest's throttle on render-card-image is
// already shared, which is what keeps the fixed path under 5 calls per 10s.
let bucket: { tokens: number; at: number } | null = null;

/** Returns ms until a token is free, or 0 if this call is allowed (and spends a token). */
function takeRateSlot(now: number): number {
  const limit = rateLimit();
  if (!limit) return 0;
  const msPerToken = limit.periodMs / limit.calls;
  const prev = bucket ?? { tokens: limit.calls, at: now };
  const tokens = Math.min(limit.calls, prev.tokens + (now - prev.at) / msPerToken);
  if (tokens < 1) {
    bucket = { tokens, at: now };
    return Math.ceil((1 - tokens) * msPerToken);
  }
  bucket = { tokens: tokens - 1, at: now };
  return 0;
}

async function publishRateLimit(
  cardId: string | undefined,
  call: number,
  msUntilFree: number,
  unthrottled: boolean,
) {
  await publishSession(currentSessionId(), {
    id: `rate-429-${cardId ?? "card"}-${call}-${currentAttempt()}`,
    emoji: "⏳",
    title: `The ink desk returned 429 for ${cardId ?? "a card"}.`,
    detail: unthrottled
      ? `No throttle. ProviderError 429, free in ${msUntilFree} ms. This call arrived with the rest of the rush.`
      : `ProviderError 429, free in ${msUntilFree} ms. The bucket allows 5 calls per 10 seconds.`,
    primitive: unthrottled ? "step.invoke" : "throttle",
    phase: "printing",
  });
}

async function publishSession(
  sessionId: string | undefined,
  input: {
    id: string;
    emoji: string;
    title: string;
    detail: string;
    primitive: PrimitiveName;
    phase: StoryPhase;
  },
): Promise<void> {
  if (!sessionId || !isSessionId(sessionId)) return;
  try {
    await inngest.realtime.publish(
      cardChannel({ sessionId }).timeline,
      timelineEntry({
        id: input.id,
        emoji: input.emoji,
        title: input.title,
        detail: input.detail,
        primitive: input.primitive,
        meters: { hoursWasted: 0, cardProgress: 0 },
        phase: input.phase,
        preserveCounters: true,
      }),
    );
  } catch (error) {
    console.error("[timeline] rate publish failed", error);
  }
}
