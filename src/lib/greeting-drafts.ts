export const GREETING_DRAFTS = [
  "Dear Grandma, the pen and I are in counseling.",
  "Dear Grandma, please accept this pumpkin.",
  "Dear Grandma, I meant to write sooner, and then I didn't.",
] as const;

export type GreetingDraft = (typeof GREETING_DRAFTS)[number];

export function isGreetingDraft(value: unknown): value is GreetingDraft {
  return (
    typeof value === "string" &&
    (GREETING_DRAFTS as readonly string[]).includes(value)
  );
}
