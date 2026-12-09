# Dave Makes One Card

Dave wants to make **one** holiday card. He is wildly distracted and burns hours on ridiculous side quests. His pen leaks ink, so he sues the pen company. His photo prints badly, so he sits five hours for an oil painter. The card stays blank while the workflow gets more elaborate.

This is a skeleton entry for Inngest's "12 Days of [weird] Workflows" build-a-thon. It registers one function, `dave-starts-card`, so the app, the serve route, and a button can be checked locally. The other eleven primitives are planned and not implemented. There is no real AI and no paid API. Anything AI-ish later (the art critic) will be a local fake, so this repo has no model API keys.

The Inngest app id is `dave-makes-one-card`. Leave that id alone.

## Run locally

Requires Node.js 22 or newer and pnpm.

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

`.env.example` sets `INNGEST_DEV=1`, which the v4 SDK needs in order to talk to the local Dev Server instead of Inngest Cloud. You can skip the copy and run `INNGEST_DEV=1 pnpm dev` instead. Leave `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY` empty for local development.

In a second terminal, point the Inngest Dev Server at the app:

```bash
npx inngest-cli@latest dev -u http://localhost:3000/api/inngest
```

Open [http://localhost:3000](http://localhost:3000) and press **Dave starts the card**. That sends the `card/dave.started` event. The Dev Server UI is at [http://localhost:8288](http://localhost:8288), where `dave-starts-card` should show two steps: "find a pen" and "open card".

## Planned 12-primitive mapping

Every row is **planned**. The skeleton only uses `step.run` inside `dave-starts-card` so the wiring can be tested.

| # | Primitive | Plan | Status |
| --- | --- | --- | --- |
| 1 | Durable steps | Each side quest is a `step.run`. | Planned |
| 2 | Fail fast | The pen leaks ink (`NonRetriableError` + `onFailure`), which leads to the lawsuit. | Planned |
| 3 | Invoke | A "Dave v. Pen Co." lawsuit child workflow (hire lawyer, file, discovery). | Planned |
| 4 | `waitForEvent` | The lawsuit waits for a jury verdict event ("Jury returns" button). | Planned |
| 5 | Sleep and cancel | A 5-hour oil-portrait sitting, cancelled by "Dave gets up for snacks" (`cancelOn`). | Planned |
| 6 | Concurrency key | The lawyer handles one case per client. | Planned |
| 7 | Throttling | The printer allows only a couple of reprints a minute. | Planned |
| 8 | Debounce | Dave obsessively refreshes the court website; only the last refresh counts. | Planned |
| 9 | Fan-out | Depositions sent to every witness at once (the cat, the barista, the pen). | Planned |
| 10 | Priority | Grandma's card goes first. | Planned |
| 11 | Batching | Legal paperwork filed in one stack. | Planned |
| 12 | Agent evals | A fake AI art critic scores the failed print vs. the portrait. | Planned |
