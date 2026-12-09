import { cardChannel, timelineEntry } from "@/inngest/channel";
import { inngest } from "@/inngest/client";
import { notifyDavesLawyer } from "@/inngest/lawyer";
import { cardAnnounced, sideQuestMeters, sleepMs } from "@/inngest/story";

/**
 * PRIMITIVE 9 — Fan-out.
 *
 * One event, card/dave.announced, wakes three separate functions. They do
 * not wait on each other. The group chat, the HOA newsletter, and Grandma's
 * neighbor each publish their own reaction.
 */
const audience = [
  {
    id: "group-chat",
    name: "The group chat reacts",
    emoji: "💬",
    title: "The group chat has seen the card.",
    detail: (note: string) =>
      `Three people are typing. None of them will send it. They are reacting to: “${note}”`,
  },
  {
    id: "hoa-newsletter",
    name: "The HOA newsletter reacts",
    emoji: "📰",
    title: "The HOA newsletter schedules the card.",
    detail: (note: string) =>
      `It will run under Lost and Found, between a casserole and a threat. The blurb quotes: “${note}”`,
  },
  {
    id: "grandmas-neighbor",
    name: "Grandma's neighbor reacts",
    emoji: "🪟",
    title: "Grandma's neighbor is already on the porch.",
    detail: (note: string) =>
      `She has a photocopy and an opinion. She heard: “${note}”`,
  },
] as const;

function hearTheAnnouncement(listener: (typeof audience)[number]) {
  return inngest.createFunction(
    {
      id: listener.id,
      name: listener.name,
      triggers: cardAnnounced,
      retries: 1,
      onFailure: async ({ error, event, step }) => {
        await notifyDavesLawyer({ step, event, error });
      },
    },
    async ({ event, step }) => {
      const { sessionId, note } = event.data;
      const channel = cardChannel({ sessionId });

      await step.realtime.publish(
        `announce-${listener.id}`,
        channel.timeline,
        timelineEntry({
          id: `announce-${listener.id}`,
          emoji: listener.emoji,
          title: listener.title,
          detail: listener.detail(note),
          primitive: "fan-out",
          meters: sideQuestMeters(event.data),
          phase: "announcing",
          preserveCounters: true,
        }),
      );

      await step.sleep(`react-${listener.id}`, sleepMs(1));
      return { heard: listener.id };
    },
  );
}

export const groupChat = hearTheAnnouncement(audience[0]);
export const hoaNewsletter = hearTheAnnouncement(audience[1]);
export const grandmasNeighbor = hearTheAnnouncement(audience[2]);
