import { Suspense } from "react";
import { CardStudio } from "@/components/card-studio";

export default function Home() {
  return (
    <Suspense
      fallback={
        <p className="px-6 py-16 text-stone-600">Warming up the glue stick…</p>
      }
    >
      <CardStudio />
    </Suspense>
  );
}
