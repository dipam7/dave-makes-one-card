import { StartCardButton } from "@/components/start-card-button";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-8 px-6 py-16">
      <header className="space-y-4 border-t-4 border-red-800 pt-6">
        <p className="text-sm font-medium tracking-wide text-red-800">
          12 Days of [weird] Workflows
        </p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          Dave Makes One Card
        </h1>
        <p className="text-lg leading-relaxed text-stone-700">
          Dave wants to make one holiday card. He is wildly distracted and
          burns hours on ridiculous side quests: the pen leaks ink, so he sues
          the pen company; the photo prints badly, so he sits for five hours
          while an oil painter works. The workflow is over-engineered on
          purpose. This page only starts the card. The rest of the quests are
          still on the drawing board.
        </p>
      </header>

      <StartCardButton />

      <section
        aria-label="Counters"
        className="grid gap-4 sm:grid-cols-2"
      >
        <article className="rounded-2xl border border-dashed border-stone-300 bg-white p-5">
          <h2 className="text-sm font-medium text-stone-500">Hours wasted</h2>
          <p className="mt-2 text-4xl font-semibold tracking-tight">—</p>
          <p className="mt-2 text-sm text-stone-500">
            Placeholder. Side quests will add hours here.
          </p>
        </article>
        <article className="rounded-2xl border border-dashed border-stone-300 bg-white p-5">
          <h2 className="text-sm font-medium text-stone-500">Card progress</h2>
          <p className="mt-2 text-4xl font-semibold tracking-tight">—</p>
          <p className="mt-2 text-sm text-stone-500">
            Placeholder. One card, still blank.
          </p>
        </article>
      </section>

      <section
        aria-labelledby="timeline-heading"
        className="rounded-2xl border border-dashed border-stone-300 bg-white p-5"
      >
        <h2 id="timeline-heading" className="text-lg font-semibold">
          Live timeline
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-stone-500">
          Placeholder. Runs of the card workflow will show up here. Nothing
          has happened yet.
        </p>
      </section>
    </main>
  );
}
