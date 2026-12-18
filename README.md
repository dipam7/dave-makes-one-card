# Dave Makes One Card

Dave wants to make **one** holiday card. He is wildly distracted and burns hours on ridiculous side quests. His pen leaks ink, so he sues the pen company. His photo prints badly, so he sits five hours for an oil painter. The card stays blank while the workflow gets more elaborate.

Story time is compressed. **One Dave-hour is two real seconds**, slept with `step.sleep`, so a verdict run is about a minute and a half. The jury is the exception: they get two real minutes, and if they never come back it is a mistrial.

There is no real AI and no paid API. Anything AI-ish later (the art critic) will be a local fake, so this repo has no model API keys.

The Inngest app id is `dave-makes-one-card`. Leave that id alone.

## Run locally

Requires Node.js 22 or newer and pnpm.

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

`.env.example` sets `INNGEST_DEV=1`, which the v4 SDK needs in order to talk to the local Dev Server instead of Inngest Cloud. You can skip the copy and run `INNGEST_DEV=1 pnpm dev` instead. Leave `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY` empty for local development. Do not commit `.env.local`.

In a second terminal, point the Inngest Dev Server at the app:

```bash
npx inngest-cli@latest dev -u http://localhost:3000/api/inngest
```

Open [http://localhost:3000](http://localhost:3000) and press **Dave starts the card**. That creates a session and sends `card/dave.started`. The live timeline follows the side quests. When the jury is out, send them back, or wait two real minutes for a mistrial. After the lawsuit he sits for a portrait (**Dave walks out** cancels it), rewrites the greeting (only the last click sticks), spams a throttled print shop, and queues errands at one store. Then he announces the card, files drafts Grandma can cut in front of, spills ideas into batches, and survives a local fake critic. When the picture is done, **Approve the card** dates it. **Cancel the card** before the delivery minute and nothing is mailed. Ignore it for about 35 seconds and it is delivered. Ignore the approval button for about 45 seconds and the draft expires with nothing sent. **Clean the drawer** runs the nightly cleanup on demand. **Watch the shop lanes** is the Day 6 burst: the neighbor's 20 cards, then Grandma's one. **Watch the ink desk** is the Day 7 burst of 15 cards, throttled or not. **Watch Dave type** is the Day 8 burst: eight edits, with debounce, without it, or across two cards. **Send to everyone** is the Day 9 list of 50 friends. **Let the paying customers cut** is the Day 10 queue: twenty free cards, then p1 and p2. **Count the card opens** is the Day 11 warehouse: 120 opens, about 24 bills when batched, or one bill each. **See which prompt they love** is the Day 12 experiment: forty cards, classic or warm, scored when the recipient reacts. The Dev Server UI is at [http://localhost:8288](http://localhost:8288). `?sabotage=1` fails the run on purpose so `onFailure` can call Dave's lawyer. `?grinch=1` is rejected before a draft exists.

## 12-primitive mapping

| # | Primitive | Plan | Status |
| --- | --- | --- | --- |
| 1 | Durable steps | Each side quest is a `step.run`. | Done. `src/inngest/quest.ts`, side quests in `src/inngest/functions/dave-makes-card.ts`, lawsuit beats in `src/inngest/functions/dave-v-pen-co.ts`. |
| 2 | Fail fast | The pen leaks ink (`NonRetriableError` + `onFailure`), which leads to the lawsuit. | Done. Caught in `src/inngest/functions/dave-makes-card.ts`. Lawyer notice in `src/inngest/lawyer.ts`, wired from both functions. |
| 3 | Invoke | A "Dave v. Pen Co." lawsuit child workflow (hire lawyer, file, discovery). | Done. `dave-makes-card` invokes `dave-v-pen-co`. |
| 4 | `waitForEvent` | The lawsuit waits for a jury verdict event ("Jury returns" button). | Done. Pause in `src/inngest/functions/dave-v-pen-co.ts`. Buttons in `src/components/card-studio.tsx`. Event from `src/app/api/card/jury/route.ts`. |
| 5 | Sleep and cancel | Dave sits five Dave-hours for an oil painter. **Dave walks out** cancels it with `cancelOn`. | Done. `src/inngest/functions/oil-portrait.ts`, invoked from `src/inngest/functions/dave-makes-card.ts`. Button in `src/components/card-studio.tsx`. Event from `src/app/api/card/walk-out/route.ts`. |
| 6 | Throttling | The print shop runs one of Dave's reprints every ten seconds (a few a minute) and queues the rest. | Done. `src/inngest/functions/print-shop.ts`. |
| 7 | Debounce | **Rewrite greeting** fires drafts. Only the last quiet one is committed. | Done. `src/inngest/functions/greeting.ts`. Button in `src/components/card-studio.tsx`. Event from `src/app/api/card/greeting/route.ts`. |
| 8 | Concurrency key | One Dave errand per store. Quill & Panic queues. The bakery does not. | Done. `src/inngest/functions/errands.ts`. |
| 9 | Fan-out | One `card/dave.announced` event. The group chat, the HOA newsletter, and Grandma's neighbor each react in their own function. | Done. `src/inngest/functions/announce.ts`. |
| 10 | Priority | `priority.run` on `event.data.rank`. Grandma (600) jumps Dave's 40th draft (-80). One job at a time, so the start order is the queue. | Done. `src/inngest/functions/draft-queue.ts`. |
| 11 | Batching | "One more idea" events batch at 3, or after 4 seconds. The timeline says the batch size. | Done. `src/inngest/functions/ideas.ts`. |
| 12 | Agent evals | A deterministic local critic (`dave-local-fake-v1`) scores the card. A second step scores that critic against a rubric. No model API and no key. | Done. `src/inngest/critic.ts`, called from `src/inngest/functions/dave-makes-card.ts`. |

All twelve are in the card. The critic is a local function, not a hosted model.

## 12 Days of Workflows, days 1–12

The published lessons are taken from [inngest/12-days-of-workflows](https://github.com/inngest/12-days-of-workflows) and run at the end of Dave's card, after the twelve side quests. Their step names, the `card/requested` event, and `render-card-image` (`retries: 10`, invoked as `render-image`) are the course's. Dave's copy and the realtime timeline sit on top. Providers are the course's fakes: no API key. `?grinch=1` is rejected in `moderate`, before any draft.

| Day | Course card | Their file | Our file |
| --- | --- | --- | --- |
| 1 | Survive failure | `days/01-survive-failure/src/functions.ts` | `src/inngest/card-shop/functions.ts` (`write-text`, then the image step) |
| 2 | Stop knocking / fail fast | `days/02-fail-fast/src/functions.ts` | `src/inngest/card-shop/functions.ts` (`moderate`, `onFailure` → `notify-sender`) |
| 3 | Split the work | `days/03-split-the-work/src/functions.ts` | `src/inngest/card-shop/functions.ts` (`renderCardImage`) |
| 4 | Wait for event | `days/04-wait-for-a-human/src/functions.ts` | `src/inngest/card-shop/functions.ts` (`save-draft`, `wait-for-approval`, `expire-draft`) |
| 5 | Sleep and cancel | `days/05-deliver-on-the-25th/src/functions.ts` | `src/inngest/card-shop/functions.ts` (`scheduleDelivery`, `cleanupDrafts`) |
| 6 | Concurrency keys | `days/06-one-user-per-lane/src/functions.ts` | `src/inngest/card-shop/lanes.ts` (`createCardLane`, `createCardBefore`) |
| 7 | Throttling | `days/07-respect-rate-limits/src/functions.ts` | `src/inngest/card-shop/functions.ts` (`renderCardImage` throttle) and `src/inngest/card-shop/rate.ts` (`renderCardImageBefore`, `createCardRate`, `createCardRateBefore`) |
| 8 | Debounce | `days/08-wait-for-quiet/src/functions.ts` | `src/inngest/card-shop/preview.ts` (`regeneratePreview`, `regeneratePreviewBefore`) |
| 9 | Fan-out | `days/09-send-to-everyone/src/functions.ts` | `src/inngest/card-shop/fanout.ts` (`sendToEveryone`, `deliverCard`, `sendToEveryoneBefore`) |
| 10 | Priority | `days/10-paid-users-first/src/functions.ts` | `src/inngest/card-shop/priority.ts` (`createCardPriority`, `createCardPriorityBefore`) |
| 11 | Batching | `days/11-batch-the-boring-stuff/src/functions.ts` | `src/inngest/card-shop/opens.ts` (`recordOpens`, `recordOpensBefore`) |
| 12 | Agent evals | `days/12-measure-what-works/src/functions.ts` | `src/inngest/card-shop/tone.ts` (`createCardTone`, `reactionScorer`) |

Day 4 waits on `card/approved` with `match: "data.cardId"`. **Approve the card** sends that event (`POST /api/card/approve`). Ignore the button and, after about 45 seconds, `expire-draft` runs and nothing is sent. The course default is `process.env.DRAFT_TTL ?? "48h"`. This app uses 45 seconds when `DRAFT_TTL` is unset. Set `DRAFT_TTL=48h` for their two-day window. It is not required.

Day 5, after that yes, sends `card/scheduled` and `schedule-delivery` runs `step.sleepUntil("wait-for-delivery-date", deliverAt)` with `cancelOn` on `card/deleted` matched by `data.cardId`. **Cancel the card** (`POST /api/card/cancel`) ends the sleep and nothing is mailed; the wax says VOID. Leave it and the card is delivered. Their date is the sender's choice. An unset `DELIVER_IN` schedules 35 real seconds out. Set `DELIVER_IN` (for example `14d`) for a longer hold. It is not required. **Clean the drawer** sends `drafts/cleanup.requested`, the same function as the cron `TZ=America/New_York 0 3 * * *`.

Day 6 is a separate burst, so it does not replace the Days 1–5 `create-card`. **Watch the shop lanes** sends 20 cards from the neighbor (account `a`) and, two seconds later, Grandma's one card `b1` (account `b`). **Each account gets a lane** uses their concurrency array: 5 slots total, 2 per `event.data.accountId`. Grandma is mailed in position 1–6. **One shared line** is their `create-card-before` with `concurrency: { limit: 5 }`, and Grandma lands at position 13 or later. The steps are still `write-text`, `render-image`, and `deliver`. Their keyed function listens on `card/requested`; this app's main card already owns that event, so the keyed burst is `card/burst.requested`. The shared lane uses their `card/requested.before`. The image bucket is not applied on those functions, which is their `IMAGE_RATE=off`.

Day 7 puts `throttle: { limit: 4, period: "10s" }` on the existing `render-card-image` (`retries: 10`, invoke-only). The image fake's token bucket (`IMAGE_RATE`, default `5/10s`) runs only inside `render-card-image` and `render-card-image-before`, so one ordinary card still gets its scripted two failures and then a drawing. **Watch the ink desk** sends 15 cards. **Throttle the ink** is their fixed path. **Let them all rush** is the unthrottled `render-card-image-before`. Their `create-card` and `create-card-before` ids, and `card/requested.before`, are already used, so the bursts are `create-card-rate`, `create-card-rate-before`, and `card/rate.requested.before`. The bucket is in-memory on one instance. Inngest's throttle is shared across Vercel isolates; the bucket is not, and sharing it would need a new store. The throttled path stays under the limit anyway, because only 4 renders start per 10 seconds.

Day 8 is `regenerate-preview` on `card/edited`, with `debounce: { key: "event.data.cardId", period: "3s" }`, and `regenerate-preview-before` on `card/edited.before` with no debounce. The step is `write-preview`, which calls the existing `writeCard`. **Watch Dave type** runs the three bursts: eight edits with debounce (one bill, the full sentence), the same eight with no debounce (eight bills), and two cards interleaved (one bill each, each card's last sentence). The greeting function's own debounce is unchanged.

Day 9 sends one card to `friend1` through `friend50`. **Send to everyone** (`?bulk=1`) opens it. **Fan it out** is `send-to-everyone`: one `card/delivery.requested` event per friend, and `deliver-card` retries only the friend whose envelope failed. **One big loop** is `send-to-everyone-before`: the whole list is one step, so the retry mails the early friends again. Delivery #25 fails once. Each click starts a new card id, so the two ledgers do not mix. The group-chat announcement fan-out is unchanged.

Day 10 queues two cards at a time. **Let the paying customers cut** (`?priority=1`) sends 20 free cards (`f1`–`f20`), waits 2 seconds, then sends `p1` and `p2`. **Paying customers cut** uses `priority: { run: "event.data.plan == 'pro' ? 120 : 0" }`, so both land at position 6 or earlier. **They wait their turn** has the same concurrency and no priority, so they finish in the last four. Their function ids and `card/requested` names are already used, so these are `create-card-priority` and `create-card-priority-before`. The image bucket stays off for this queue. The Grandma draft-queue priority is unchanged.

Day 11 batches `card/opened` with `batchEvents: { maxSize: 5, timeout: "5s" }`. The course uses 50. This plan rejects a batch larger than 5, and that rejection fails the whole app sync, so neither function would register. **Count the card opens** (`?opens=1`) sends 120 opens across `c1`–`c30`, twelve sends of ten about 180ms apart. **Stack them, then bill** is `record-opens`: one `insert-opens` step per batch, so the warehouse bills about 24 writes of 5 rows. **Bill every open** is `record-opens-before`: 120 writes of 1 row. The ids and event names were free, so they stay the course's. Dave's idea tray (`idea-batch`, max size 3) is unchanged.

Day 12 runs `group.experiment("card-tone")` with a 50/50 split between `write-classic` and `write-warm`, scores `fits-on-card` immediately, and defers `score-recipient-reaction` until `card/reacted`. Their `create-card` id and `card/requested` event are Days 1–5, so this is `create-card-tone` on `card/tone.requested`. The scorer id and `card/reacted` were free. **See which prompt they love** (`?tone=1`) sends forty cards. Once they are delivered, each recipient reacts. In this fake, warm is loved about 70% of the time and classic about 40%. There is no before function: the before is shipping the warmer prompt and guessing. The course source waits `"7d"`; unset `REACTION_TTL` uses the scenario's 60 seconds. `scoreMiddleware()` sits on the existing client next to the chaos middleware. The local critic is unchanged. The Dev Server does not draw the experiment, so the page shows the two love rates.

The image is a keyless SVG data URL from `src/inngest/card-shop/fakes.ts`. The first two calls throw `RetryAfterError("LLM rate limited", …)` and the third draws the card. `write-text` runs once. No new environment variable is required.

## Live timeline

The timeline uses **Inngest Realtime**, built into the v4 SDK. There is no extra package and no new secret. Realtime is included on Inngest's free plan.

Each click of **Dave starts the card** creates a session id and subscribes to `card:<sessionId>`, topic `timeline`. The browser waits until the socket is open before the event is sent, so the first hour is not missed. `GET /api/realtime/token` mints the subscription token with `getClientSubscriptionToken`. `INNGEST_SIGNING_KEY` stays on the server. The token can only read that one channel and topic. Functions publish with durable `step.realtime.publish`.

Production already has `INNGEST_SIGNING_KEY` and `INNGEST_EVENT_KEY` from the Inngest integration. No new environment variable is required. Do not set `INNGEST_DEV` in production.

A refresh mid-run joins the channel late and only shows what happens next. Realtime does not replay history.
