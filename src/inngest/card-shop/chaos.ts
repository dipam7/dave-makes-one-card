import { AsyncLocalStorage } from "node:async_hooks";
import { Middleware, RetryAfterError } from "inngest";
import { ProviderError } from "@/inngest/card-shop/errors";

/**
 * Port of `packages/shared/src/chaos.ts` from inngest/12-days-of-workflows.
 * Lesson code never receives the chaos object. The middleware parks
 * `event.data.chaos` and `event.data.cardId` where the fakes can read them,
 * and copies both onto `step.invoke` payloads so the image function inherits
 * the parent's failure script.
 */
export type ChaosSpec = {
  failTimes: number;
  afterCalls?: number;
  status?: 429 | 500;
  retryAfterMs?: number;
  retryInMs?: number;
};

export type Chaos = { llm?: ChaosSpec; image?: ChaosSpec; mail?: ChaosSpec };

type RunStore = {
  cardId?: string;
  sessionId?: string;
  chaos?: Chaos;
  hoursWasted?: number;
  sentAt?: number;
  fn?: string;
  attempt: number;
};

const runStore = new AsyncLocalStorage<RunStore>();
const calls = new Map<string, number>();

function storeFrom(args: {
  ctx: { event?: { data?: unknown }; attempt?: number };
  fn: { id: () => string };
}): RunStore {
  const data = (args.ctx.event?.data ?? {}) as {
    cardId?: unknown;
    sessionId?: unknown;
    chaos?: Chaos;
    hoursWasted?: unknown;
    sentAt?: unknown;
  };
  return {
    cardId: typeof data.cardId === "string" ? data.cardId : undefined,
    sessionId: typeof data.sessionId === "string" ? data.sessionId : undefined,
    chaos: data.chaos,
    hoursWasted: typeof data.hoursWasted === "number" ? data.hoursWasted : undefined,
    sentAt: typeof data.sentAt === "number" ? data.sentAt : undefined,
    fn: args.fn.id(),
    attempt: args.ctx.attempt ?? 0,
  };
}

export const chaosMiddleware = class ChaosMiddleware extends Middleware.BaseMiddleware {
  readonly id = "12days-chaos";

  wrapFunctionHandler(args: Middleware.WrapFunctionHandlerArgs) {
    return runStore.run(storeFrom(args), () => args.next());
  }

  wrapStepHandler(args: Middleware.WrapStepHandlerArgs) {
    return runStore.run(storeFrom(args), () => args.next());
  }

  transformSendEvent(arg: Middleware.TransformSendEventArgs) {
    const store = runStore.getStore();
    if (!store?.cardId && !store?.chaos && !store?.sessionId) return arg;
    return {
      ...arg,
      events: arg.events.map((event) => ({
        ...event,
        data: withRunStore(
          event.data && typeof event.data === "object"
            ? (event.data as Record<string, unknown>)
            : {},
        ),
      })),
    };
  }

  transformStepInput(arg: Middleware.TransformStepInputArgs) {
    const input = arg.input as unknown as [
      { payload?: { data?: Record<string, unknown> } },
      ...unknown[],
    ];
    const [opts, ...rest] = input;
    if (arg.stepInfo.stepType !== "invoke" || !opts?.payload) return arg;
    const store = runStore.getStore();
    if (!store?.cardId && !store?.chaos) return arg;
    const payload = { ...opts.payload, data: withRunStore(opts.payload.data) };
    return {
      ...arg,
      input: [{ ...opts, payload }, ...rest] as unknown as typeof arg.input,
    };
  }
};

function withRunStore(data: Record<string, unknown> | undefined): Record<string, unknown> {
  const store = runStore.getStore();
  if (!store) return data ?? {};
  return {
    ...(store.cardId ? { cardId: store.cardId } : {}),
    ...(store.sessionId ? { sessionId: store.sessionId } : {}),
    ...(store.chaos ? { chaos: store.chaos } : {}),
    ...(typeof store.hoursWasted === "number"
      ? { hoursWasted: store.hoursWasted, sentAt: store.sentAt }
      : {}),
    ...data,
  };
}

export function currentCardId(): string | undefined {
  return runStore.getStore()?.cardId;
}

export function currentSessionId(): string | undefined {
  return runStore.getStore()?.sessionId;
}

export function currentFnId(): string | undefined {
  return runStore.getStore()?.fn;
}

export function currentClock(): { hoursWasted: number; sentAt: number } {
  const store = runStore.getStore();
  return {
    hoursWasted: store?.hoursWasted ?? 0,
    sentAt: store?.sentAt ?? 0,
  };
}

export function currentAttempt(): number {
  return runStore.getStore()?.attempt ?? 0;
}

/**
 * 1-based call number for this card and provider.
 * The in-process count covers a step that is retried inside one process.
 * The function `attempt` covers a retry that lands in a fresh isolate, where
 * the map would otherwise start over and fail the image forever.
 */
export function nextCallNumber(provider: string): number {
  const cardId = currentCardId() ?? "-";
  const key = `${cardId}:${provider}`;
  const local = (calls.get(key) ?? 0) + 1;
  calls.set(key, local);
  return Math.max(local, currentAttempt() + 1);
}

/**
 * How this call should fail, or null to succeed.
 * A 429 becomes `RetryAfterError("LLM rate limited", retryAfterMs ?? "1m")`
 * so the demo waits on the provider's hint (a couple of seconds here) instead
 * of the Dev Server's default backoff. `retryInMs` is the course's camera
 * shortcut for the same idea.
 */
export function chaosFailure(
  provider: keyof Chaos,
  callNumber: number,
): { status: 429 | 500; error: Error } | null {
  const spec = runStore.getStore()?.chaos?.[provider];
  if (!spec) return null;
  const after = spec.afterCalls ?? 0;
  if (callNumber <= after || callNumber > after + spec.failTimes) return null;
  const providerError = new ProviderError(spec.status ?? 500, spec.retryAfterMs);
  if (spec.status === 429) {
    const retryAfter = spec.retryInMs ?? spec.retryAfterMs ?? "1m";
    return {
      status: 429,
      error: new RetryAfterError("LLM rate limited", retryAfter, { cause: providerError }),
    };
  }
  if (spec.retryInMs === undefined) return { status: providerError.status, error: providerError };
  return {
    status: providerError.status,
    error: new RetryAfterError(providerError.message, spec.retryInMs, { cause: providerError }),
  };
}
