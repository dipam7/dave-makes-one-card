import { NextResponse } from "next/server";
import { inngest } from "@/inngest/client";

export async function POST() {
  try {
    const { ids } = await inngest.send({
      name: "card/dave.started",
      data: { occasion: "holiday" },
    });

    return NextResponse.json({ ok: true, ids });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to send the event.";

    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
