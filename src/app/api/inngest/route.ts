import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import { functions } from "@/inngest/functions";

// Platform ceiling for a step request. Sleeps and the jury wait suspend
// before this, because the client checkpoints at 8 seconds.
export const maxDuration = 60;

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions,
});
