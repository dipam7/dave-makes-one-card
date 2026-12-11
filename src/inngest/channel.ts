import { realtime } from "inngest";
import { z } from "zod";

/**
 * One realtime topic carries the whole timeline. `messages.all` keeps every
 * publish, in order, for this session's channel.
 */
export const primitiveSchema = z.enum([
  "step.run",
  "step.sleep",
  "NonRetriableError",
  "step.invoke",
  "step.waitForEvent",
  "onFailure",
  "cancelOn",
  "throttle",
  "debounce",
  "concurrency",
  "fan-out",
  "priority",
  "batch",
  "eval",
  "RetryAfterError",
]);

export const phaseSchema = z.enum([
  "working",
  "leaked",
  "suing",
  "awaiting-jury",
  "verdict",
  "sitting",
  "printing",
  "rewriting",
  "errand",
  "announcing",
  "queue",
  "ideas",
  "critique",
  "finishing",
  "approval",
  "done",
  "failed",
]);

export const timelineEntrySchema = z.object({
  id: z.string(),
  emoji: z.string(),
  title: z.string(),
  detail: z.string(),
  primitive: primitiveSchema,
  daveHours: z.number(),
  hoursDelta: z.number(),
  cardProgress: z.number(),
  progressDelta: z.number(),
  phase: phaseSchema,
  awaitingJury: z.boolean(),
  awaitingWalkout: z.boolean(),
  awaitingRewrite: z.boolean(),
  awaitingApproval: z.boolean(),
  awaitingDelivery: z.boolean(),
  preserveCounters: z.boolean(),
  cardLine: z.string(),
  imageUrl: z.string().optional(),
  mailed: z.boolean().optional(),
  seal: z.enum(["held", "dated", "sent", "void"]).optional(),
});

export type TimelineEntry = z.infer<typeof timelineEntrySchema>;
export type PrimitiveName = z.infer<typeof primitiveSchema>;
export type StoryPhase = z.infer<typeof phaseSchema>;

export const cardChannel = realtime.channel({
  name: ({ sessionId }: { sessionId: string }) => `card:${sessionId}`,
  topics: {
    timeline: { schema: timelineEntrySchema },
  },
});

export type Meters = {
  hoursWasted: number;
  cardProgress: number;
};

export const ZERO_METERS: Meters = { hoursWasted: 0, cardProgress: 0 };

export function clampProgress(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function advance(meters: Meters, hours: number, progress: number): Meters {
  return {
    hoursWasted: meters.hoursWasted + hours,
    cardProgress: clampProgress(meters.cardProgress + progress),
  };
}

export function timelineEntry(input: {
  id: string;
  emoji: string;
  title: string;
  detail: string;
  primitive: PrimitiveName;
  meters: Meters;
  hoursDelta?: number;
  progressDelta?: number;
  phase: StoryPhase;
  awaitingJury?: boolean;
  awaitingWalkout?: boolean;
  awaitingRewrite?: boolean;
  awaitingApproval?: boolean;
  awaitingDelivery?: boolean;
  preserveCounters?: boolean;
  cardLine?: string;
  imageUrl?: string;
  mailed?: boolean;
  seal?: "held" | "dated" | "sent" | "void";
}): TimelineEntry {
  return {
    id: input.id,
    emoji: input.emoji,
    title: input.title,
    detail: input.detail,
    primitive: input.primitive,
    daveHours: input.meters.hoursWasted,
    hoursDelta: input.hoursDelta ?? 0,
    cardProgress: input.meters.cardProgress,
    progressDelta: input.progressDelta ?? 0,
    phase: input.phase,
    awaitingJury: input.awaitingJury ?? false,
    awaitingWalkout: input.awaitingWalkout ?? false,
    awaitingRewrite: input.awaitingRewrite ?? false,
    awaitingApproval: input.awaitingApproval ?? false,
    awaitingDelivery: input.awaitingDelivery ?? false,
    preserveCounters: input.preserveCounters ?? false,
    cardLine: input.cardLine ?? "",
    ...(input.imageUrl ? { imageUrl: input.imageUrl } : {}),
    ...(input.mailed === undefined ? {} : { mailed: input.mailed }),
    ...(input.seal ? { seal: input.seal } : {}),
  };
}

export function sessionIdFromFailure(event: {
  data?: {
    event?: {
      data?: unknown;
    } | null;
  };
}): string | null {
  const data = event.data?.event?.data;
  if (!data || typeof data !== "object") return null;
  const sessionId = (data as { sessionId?: unknown }).sessionId;
  return typeof sessionId === "string" && sessionId.length > 0 ? sessionId : null;
}

/** Shown when a function actually fails and onFailure runs. */
export function lawyerNotifiedEntry(message: string, hoursWasted = 0): TimelineEntry {
  return timelineEntry({
    id: "daves-lawyer-notified",
    emoji: "⚖️",
    title: "Dave's lawyer has been notified",
    detail: `He was halfway through deposing a stapler, but he cleared his calendar. The filing says: "${message}"`,
    primitive: "onFailure",
    meters: { hoursWasted, cardProgress: 0 },
    phase: "failed",
    preserveCounters: true,
  });
}
