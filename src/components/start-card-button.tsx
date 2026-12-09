"use client";

import { useState, useTransition } from "react";

type SendResult = {
  ok: boolean;
  message: string;
};

export function StartCardButton() {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<SendResult | null>(null);

  function startCard() {
    startTransition(async () => {
      try {
        const response = await fetch("/api/card/start", { method: "POST" });
        const body = (await response.json()) as {
          ok?: boolean;
          ids?: string[];
          error?: string;
        };

        if (!response.ok || !body.ok) {
          setResult({
            ok: false,
            message: body.error ?? `Request failed (${response.status}).`,
          });
          return;
        }

        const ids = body.ids?.filter(Boolean).join(", ");
        setResult({
          ok: true,
          message: ids
            ? `Sent card/dave.started. Event ids: ${ids}.`
            : "Sent card/dave.started.",
        });
      } catch {
        setResult({
          ok: false,
          message: "Could not send the event. Is the dev server running?",
        });
      }
    });
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <button
        type="button"
        onClick={startCard}
        disabled={isPending}
        className="rounded-full bg-red-800 px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:bg-red-900 disabled:cursor-wait disabled:opacity-70"
      >
        {isPending ? "Finding a pen…" : "Dave starts the card"}
      </button>
      <p
        role="status"
        aria-live="polite"
        className={`min-h-5 text-sm ${result?.ok === false ? "text-red-800" : "text-stone-600"}`}
      >
        {result?.message ?? "Sends the card/dave.started event."}
      </p>
    </div>
  );
}
