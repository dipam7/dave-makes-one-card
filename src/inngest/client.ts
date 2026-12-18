import { Inngest } from "inngest";
import { scoreMiddleware } from "inngest/experimental";
import { chaosMiddleware } from "@/inngest/card-shop/chaos";

// This app id is permanent. Renaming it would orphan every run and event.
// Local dev uses INNGEST_DEV=1 from .env.local. Production uses the signing
// key already set on Vercel. Do not hardcode isDev.
//
// Checkpointing is on by default in SDK v4. maxRuntime stays under the
// platform limit so a sleep or the jury wait can suspend before Vercel cuts
// the request.
export const inngest = new Inngest({
  id: "dave-makes-one-card",
  middleware: [chaosMiddleware, scoreMiddleware()],
  checkpointing: {
    maxRuntime: "8s",
  },
});
