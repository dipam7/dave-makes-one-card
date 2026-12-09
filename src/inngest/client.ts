import { Inngest } from "inngest";

// This app id is permanent. Renaming it would orphan every run and event.
export const inngest = new Inngest({ id: "dave-makes-one-card" });
