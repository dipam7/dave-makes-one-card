/**
 * Same shape as `@12days/shared` `ProviderError`.
 * The course uses this so a fake provider can say 429 or 500 without a real API.
 */
export class ProviderError extends Error {
  constructor(
    public status: 429 | 500,
    public retryAfterMs?: number,
  ) {
    super(
      retryAfterMs === undefined
        ? `Provider responded ${status}`
        : `Provider responded ${status}, retry after ${retryAfterMs} ms`,
    );
    this.name = "ProviderError";
  }
}
