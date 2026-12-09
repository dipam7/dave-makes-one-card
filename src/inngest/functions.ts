import { inngest } from "./client";

export const daveStartsCard = inngest.createFunction(
  {
    id: "dave-starts-card",
    name: "Dave starts the card",
    triggers: { event: "card/dave.started" },
  },
  async ({ step }) => {
    const pen = await step.run("find a pen", async () => {
      return "Dave finds a ballpoint behind the couch. It clicks. It also weeps a little ink, which he decides is a problem for later.";
    });

    const card = await step.run("open card", async () => {
      return "Dave opens one blank holiday card, holds the pen over it, and immediately thinks of a lawsuit and an oil portrait.";
    });

    return { pen, card };
  },
);
