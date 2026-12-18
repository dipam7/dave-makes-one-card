import {
  grandmasNeighbor,
  groupChat,
  hoaNewsletter,
} from "@/inngest/functions/announce";
import {
  cleanupDrafts,
  createCard,
  noteCardDeleted,
  renderCardImage,
  scheduleDelivery,
} from "@/inngest/card-shop/functions";
import { deliverCard, sendToEveryone, sendToEveryoneBefore } from "@/inngest/card-shop/fanout";
import { createCardBefore, createCardLane } from "@/inngest/card-shop/lanes";
import { recordOpens, recordOpensBefore } from "@/inngest/card-shop/opens";
import { createCardTone, reactionScorer } from "@/inngest/card-shop/tone";
import { createCardPriority, createCardPriorityBefore } from "@/inngest/card-shop/priority";
import { regeneratePreview, regeneratePreviewBefore } from "@/inngest/card-shop/preview";
import { createCardRate, createCardRateBefore, renderCardImageBefore } from "@/inngest/card-shop/rate";
import { daveMakesCard } from "@/inngest/functions/dave-makes-card";
import { daveVPenCo } from "@/inngest/functions/dave-v-pen-co";
import { draftQueue } from "@/inngest/functions/draft-queue";
import { storeErrand } from "@/inngest/functions/errands";
import { commitGreeting } from "@/inngest/functions/greeting";
import { ideaBatch } from "@/inngest/functions/ideas";
import { oilPortrait } from "@/inngest/functions/oil-portrait";
import { printShop } from "@/inngest/functions/print-shop";

export const functions = [
  daveMakesCard,
  createCard,
  renderCardImage,
  scheduleDelivery,
  noteCardDeleted,
  cleanupDrafts,
  createCardLane,
  createCardBefore,
  createCardRate,
  createCardRateBefore,
  renderCardImageBefore,
  regeneratePreview,
  regeneratePreviewBefore,
  sendToEveryone,
  deliverCard,
  sendToEveryoneBefore,
  createCardPriority,
  createCardPriorityBefore,
  recordOpens,
  recordOpensBefore,
  createCardTone,
  reactionScorer,
  daveVPenCo,
  oilPortrait,
  printShop,
  commitGreeting,
  storeErrand,
  groupChat,
  hoaNewsletter,
  grandmasNeighbor,
  draftQueue,
  ideaBatch,
];
