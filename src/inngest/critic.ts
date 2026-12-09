/**
 * A deterministic stand-in for a model. No network, no key, no token.
 * The same card always gets the same scores. The eval step checks this
 * output against the rubric instead of trusting the comment.
 */
export const LOCAL_MODEL = "dave-local-fake-v1";

const PASS_AT = 60;

export type CritiqueScores = {
  grandma: number;
  sincerity: number;
  ink: number;
  closure: number;
};

export type Critique = {
  model: typeof LOCAL_MODEL;
  scores: CritiqueScores;
  total: number;
  verdict: "pass" | "fail";
  comment: string;
};

export type EvalCheck = {
  name: string;
  ok: boolean;
};

export type CritiqueEval = {
  passed: number;
  total: number;
  pass: boolean;
  checks: EvalCheck[];
};

export function critiqueCard(source: string | null): Critique {
  const text = source?.trim() ?? "";
  const scores: CritiqueScores = {
    grandma: /grandma/i.test(text) ? 25 : 0,
    sincerity: text.length > 40 ? 25 : text.length > 12 ? 10 : 0,
    ink: 15,
    closure: text.length > 0 ? 10 : 0,
  };
  const total = scores.grandma + scores.sincerity + scores.ink + scores.closure;
  const verdict = total >= PASS_AT ? "pass" : "fail";
  const comment =
    verdict === "pass"
      ? `Score ${total}/100. The local model is prepared to let this leave the house, which is not the same as liking it. Grandma ${scores.grandma}, sincerity ${scores.sincerity}, ink ${scores.ink}, closure ${scores.closure}.`
      : `Score ${total}/100. The local model recommends the drawer. Grandma ${scores.grandma}, sincerity ${scores.sincerity}, ink ${scores.ink}, closure ${scores.closure}.`;

  return { model: LOCAL_MODEL, scores, total, verdict, comment };
}

/** Scores the critic, not the card. A wrong total or a rented model name fails. */
export function evaluateCritique(critique: Critique): CritiqueEval {
  const sum =
    critique.scores.grandma +
    critique.scores.sincerity +
    critique.scores.ink +
    critique.scores.closure;
  const checks: EvalCheck[] = [
    { name: "names the local model", ok: critique.model === LOCAL_MODEL },
    {
      name: "scores stay inside the rubric",
      ok: Object.values(critique.scores).every(
        (score) => Number.isInteger(score) && score >= 0 && score <= 25,
      ),
    },
    { name: "total is the sum of the scores", ok: critique.total === sum },
    {
      name: "verdict matches the cutoff",
      ok: critique.verdict === (critique.total >= PASS_AT ? "pass" : "fail"),
    },
    {
      name: "comment cites the total",
      ok: critique.comment.includes(`${critique.total}/100`),
    },
  ];
  const passed = checks.filter((check) => check.ok).length;
  return { passed, total: checks.length, pass: passed === checks.length, checks };
}
