import { daveMakesCard } from "@/inngest/functions/dave-makes-card";
import { daveVPenCo } from "@/inngest/functions/dave-v-pen-co";
import { storeErrand } from "@/inngest/functions/errands";
import { commitGreeting } from "@/inngest/functions/greeting";
import { oilPortrait } from "@/inngest/functions/oil-portrait";
import { printShop } from "@/inngest/functions/print-shop";

export const functions = [
  daveMakesCard,
  daveVPenCo,
  oilPortrait,
  printShop,
  commitGreeting,
  storeErrand,
];
