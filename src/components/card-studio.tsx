"use client";

import { useRealtime } from "inngest/react";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { cardChannel, type TimelineEntry } from "@/inngest/channel";
import {
  BatchMeter,
  EnvelopeGrid,
  InkGauge,
  LaneChart,
  LoveChart,
  PrimitiveStrip,
  QueueStrip,
  ReactionGrid,
  StoryStage,
  StoryStrip,
  TypingChart,
  keepsakeSeal,
  litPrimitives,
  storyChapter,
} from "@/components/studio-visuals";
import { GREETING_DRAFTS, type GreetingDraft } from "@/lib/greeting-drafts";

const TOPICS = ["timeline"] as const;

type Verdict = "dave-wins" | "pen-co-wins";

export function CardStudio() {
  const params = useSearchParams();
  const sabotage = params.get("sabotage") === "1";
  const grinch = params.get("grinch") === "1";
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [lanes, setLanes] = useState(params.get("lanes") === "1");
  const [ink, setInk] = useState(params.get("ink") === "1");
  const [typing, setTyping] = useState(params.get("typing") === "1");
  const bulkLink = params.get("bulk") === "1";
  const [bulk, setBulk] = useState(bulkLink);
  const [bulkRun, setBulkRun] = useState<"bulk-50" | "bulk-50-before" | null>(null);
  const priorityLink = !bulkLink && params.get("priority") === "1";
  const [priority, setPriority] = useState(priorityLink);
  const [priorityRun, setPriorityRun] = useState<
    "pro-arrives-late" | "pro-arrives-late-before" | null
  >(null);
  const opensLink = !bulkLink && !priorityLink && params.get("opens") === "1";
  const [opens, setOpens] = useState(opensLink);
  const [opensRun, setOpensRun] = useState<"opens-120" | "opens-120-before" | null>(null);
  const [tone, setTone] = useState(!bulkLink && !priorityLink && !opensLink && params.get("tone") === "1");
  const [toneRun, setToneRun] = useState<"experiment-40" | null>(null);

  useEffect(() => {
    const open =
      params.get("bulk") === "1" ||
      params.get("priority") === "1" ||
      params.get("opens") === "1" ||
      params.get("tone") === "1";
    if (!open) return;
    const timer = window.setTimeout(() => {
      setSessionId((current) => current ?? crypto.randomUUID());
    }, 0);
    return () => window.clearTimeout(timer);
  }, [params]);

  return (
    <main className="desk">
      <div className="workspace">
        <header className="masthead">
          <div>
            <p className="kicker">A holiday, technically</p>
            <h1>Dave makes one card.</h1>
            <p className="lede">
              He only wanted to write one holiday card. He will find a pen,
              reject fourteen reds, sue the pen, and maybe finish before the
              jury gets hungry. One Dave-hour is two real seconds. The jury is
              not.
            </p>
          </div>
          <p className="stamp">
            One
            <br />
            (1) card
          </p>
        </header>

        {sessionId ? (
          <LiveSession
            sessionId={sessionId}
            sabotage={sabotage}
            grinch={grinch}
            lanes={lanes}
            ink={ink}
            typing={typing}
            bulk={bulk}
            bulkRun={bulkRun}
            onBulkRun={(scenario) => {
              setBulkRun(scenario);
              setSessionId(crypto.randomUUID());
            }}
            priority={priority}
            priorityRun={priorityRun}
            onPriorityRun={(scenario) => {
              setPriorityRun(scenario);
              setSessionId(crypto.randomUUID());
            }}
            opens={opens}
            opensRun={opensRun}
            onOpensRun={(scenario) => {
              setOpensRun(scenario);
              setSessionId(crypto.randomUUID());
            }}
            tone={tone}
            toneRun={toneRun}
            onToneRun={(scenario) => {
              setToneRun(scenario);
              setSessionId(crypto.randomUUID());
            }}
            onReset={() => setSessionId(null)}
          />
        ) : (
          <Lobby
            sabotage={sabotage}
            grinch={grinch}
            onStart={() => {
              setLanes(false);
              setInk(false);
              setTyping(false);
              setBulk(false);
              setBulkRun(null);
              setPriority(false);
              setPriorityRun(null);
              setOpens(false);
              setOpensRun(null);
              setTone(false);
              setToneRun(null);
              setSessionId(crypto.randomUUID());
            }}
            onLanes={() => {
              setLanes(true);
              setInk(false);
              setTyping(false);
              setBulk(false);
              setBulkRun(null);
              setPriority(false);
              setPriorityRun(null);
              setOpens(false);
              setOpensRun(null);
              setTone(false);
              setToneRun(null);
              setSessionId(crypto.randomUUID());
            }}
            onInk={() => {
              setLanes(false);
              setInk(true);
              setTyping(false);
              setBulk(false);
              setBulkRun(null);
              setPriority(false);
              setPriorityRun(null);
              setOpens(false);
              setOpensRun(null);
              setTone(false);
              setToneRun(null);
              setSessionId(crypto.randomUUID());
            }}
            onTyping={() => {
              setLanes(false);
              setInk(false);
              setTyping(true);
              setBulk(false);
              setBulkRun(null);
              setPriority(false);
              setPriorityRun(null);
              setOpens(false);
              setOpensRun(null);
              setTone(false);
              setToneRun(null);
              setSessionId(crypto.randomUUID());
            }}
            onBulk={() => {
              setLanes(false);
              setInk(false);
              setTyping(false);
              setBulk(true);
              setBulkRun(null);
              setPriority(false);
              setPriorityRun(null);
              setOpens(false);
              setOpensRun(null);
              setTone(false);
              setToneRun(null);
              setSessionId(crypto.randomUUID());
            }}
            onPriority={() => {
              setLanes(false);
              setInk(false);
              setTyping(false);
              setBulk(false);
              setBulkRun(null);
              setPriority(true);
              setPriorityRun(null);
              setOpens(false);
              setOpensRun(null);
              setTone(false);
              setToneRun(null);
              setSessionId(crypto.randomUUID());
            }}
            onOpens={() => {
              setLanes(false);
              setInk(false);
              setTyping(false);
              setBulk(false);
              setBulkRun(null);
              setPriority(false);
              setPriorityRun(null);
              setOpens(true);
              setOpensRun(null);
              setTone(false);
              setToneRun(null);
              setSessionId(crypto.randomUUID());
            }}
            onTone={() => {
              setLanes(false);
              setInk(false);
              setTyping(false);
              setBulk(false);
              setBulkRun(null);
              setPriority(false);
              setPriorityRun(null);
              setOpens(false);
              setOpensRun(null);
              setTone(true);
              setToneRun(null);
              setSessionId(crypto.randomUUID());
            }}
          />
        )}
      </div>
    </main>
  );
}

function Lobby({
  sabotage,
  grinch,
  onStart,
  onLanes,
  onInk,
  onTyping,
  onBulk,
  onPriority,
  onOpens,
  onTone,
}: {
  sabotage: boolean;
  grinch: boolean;
  onStart: () => void;
  onLanes: () => void;
  onInk: () => void;
  onTyping: () => void;
  onBulk: () => void;
  onPriority: () => void;
  onOpens: () => void;
  onTone: () => void;
}) {
  return (
    <section className="sheet">
      {sabotage ? (
        <p className="sabotage">
          Sabotage is on. Dave will fail the run on purpose so his lawyer gets
          the call.
        </p>
      ) : null}
      {grinch ? (
        <p className="sabotage">
          The prompt mentions the Grinch. Moderation will reject the card and
          tell the sender once.
        </p>
      ) : null}
      <div className="meters">
        <Meter label="Hours wasted" value="0" hint="Dave-hours, not yours" />
        <ProgressMeter progress={0} />
      </div>
      <StoryStrip />
      <PrimitiveStrip lit={new Set()} />
      <div className="stage">
        <Stationery progress={0} cardLine="" imageUrl="" done={false} mailed={false} seal={undefined} />
        <div>
          <p className="empty">
            The timeline is empty, which is the only calm moment in this
            project. Starting waits until the live connection is open, so the
            first hour is not missed.
          </p>
          <div className="actions">
            <button type="button" className="primary" onClick={onStart}>
              Dave starts the card
            </button>
            <button type="button" className="choice" onClick={onLanes}>
              Watch the shop lanes
            </button>
            <button type="button" className="choice" onClick={onInk}>
              Watch the ink desk
            </button>
            <button type="button" className="choice" onClick={onTyping}>
              Watch Dave type
            </button>
            <button type="button" className="choice" onClick={onBulk}>
              Send to everyone
            </button>
            <button type="button" className="choice" onClick={onPriority}>
              Let the paying customers cut
            </button>
            <button type="button" className="choice" onClick={onOpens}>
              Count the card opens
            </button>
            <button type="button" className="choice" onClick={onTone}>
              See which prompt they love
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function LiveSession({
  sessionId,
  sabotage,
  grinch,
  lanes,
  ink,
  typing,
  bulk,
  bulkRun,
  onBulkRun,
  priority,
  priorityRun,
  onPriorityRun,
  opens,
  opensRun,
  onOpensRun,
  tone,
  toneRun,
  onToneRun,
  onReset,
}: {
  sessionId: string;
  sabotage: boolean;
  grinch: boolean;
  lanes: boolean;
  ink: boolean;
  typing: boolean;
  bulk: boolean;
  bulkRun: "bulk-50" | "bulk-50-before" | null;
  onBulkRun: (scenario: "bulk-50" | "bulk-50-before") => void;
  priority: boolean;
  priorityRun: "pro-arrives-late" | "pro-arrives-late-before" | null;
  onPriorityRun: (scenario: "pro-arrives-late" | "pro-arrives-late-before") => void;
  opens: boolean;
  opensRun: "opens-120" | "opens-120-before" | null;
  onOpensRun: (scenario: "opens-120" | "opens-120-before") => void;
  tone: boolean;
  toneRun: "experiment-40" | null;
  onToneRun: (scenario: "experiment-40") => void;
  onReset: () => void;
}) {
  const posted = useRef(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [juryError, setJuryError] = useState<string | null>(null);
  const [sendingVerdict, setSendingVerdict] = useState(false);
  const [verdictSent, setVerdictSent] = useState(false);
  const [walkError, setWalkError] = useState<string | null>(null);
  const [walkingOut, setWalkingOut] = useState(false);
  const [walkedOut, setWalkedOut] = useState(false);
  const [rewriteError, setRewriteError] = useState<string | null>(null);
  const [sendingDraft, setSendingDraft] = useState(false);
  const [latestDraft, setLatestDraft] = useState<string | null>(null);
  const [approvalError, setApprovalError] = useState<string | null>(null);
  const [sendingApproval, setSendingApproval] = useState(false);
  const [approvalSent, setApprovalSent] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [sendingCancel, setSendingCancel] = useState(false);
  const [cancelSent, setCancelSent] = useState(false);
  const [cleanupError, setCleanupError] = useState<string | null>(null);
  const [sendingCleanup, setSendingCleanup] = useState(false);
  const [laneMode, setLaneMode] = useState<"keyed" | "shared">("keyed");
  const [sendingBurst, setSendingBurst] = useState(false);
  const [burstError, setBurstError] = useState<string | null>(null);
  const [burstSent, setBurstSent] = useState(false);
  const [sendingRush, setSendingRush] = useState(false);
  const [rushError, setRushError] = useState<string | null>(null);
  const [rushSent, setRushSent] = useState(false);
  const [rushMode, setRushMode] = useState<"throttled" | "open" | null>(null);
  const [typeScenario, setTypeScenario] = useState<string | null>(null);
  const [sendingType, setSendingType] = useState(false);
  const [typeError, setTypeError] = useState<string | null>(null);
  const [cardMessage, setCardMessage] = useState("");
  const [cardMessageOpen, setCardMessageOpen] = useState("");
  const listRef = useRef<HTMLOListElement>(null);

  const channel = useMemo(() => cardChannel({ sessionId }), [sessionId]);
  const { connectionStatus, error, messages } = useRealtime({
    channel,
    topics: TOPICS,
    token: () => fetchTimelineToken(sessionId),
    key: sessionId,
    autoCloseOnTerminal: false,
    pauseOnHidden: false,
    historyLimit: 200,
  });

  const entries = useMemo(() => readTimeline(messages.all), [messages.all]);
  const counters = useMemo(() => readCounters(entries), [entries]);
  const latest = entries[entries.length - 1];
  const cardLine = [...entries].reverse().find((entry) => entry.cardLine)?.cardLine ?? "";
  const imageUrl = [...entries].reverse().find((entry) => entry.imageUrl)?.imageUrl ?? "";
  const finished = entries.some((entry) => entry.phase === "done");
  const awaitingJury = latest?.awaitingJury === true && !verdictSent;
  const awaitingWalkout = latest?.awaitingWalkout === true && !walkedOut;
  const awaitingRewrite = latest?.awaitingRewrite === true;
  const awaitingApproval = latest?.awaitingApproval === true && !approvalSent;
  const seal = [...entries].reverse().find((entry) => entry.seal)?.seal;
  const mailed = seal === "sent";
  const holdingForDelivery =
    entries.some((entry) => entry.awaitingDelivery) && seal !== "sent" && seal !== "void" && !cancelSent;
  const canClean = entries.some(
    (entry) => entry.id === "draft-is-waiting" || entry.id === "wait-for-delivery-date",
  );
  const laneRows = entries.filter((entry) => entry.id.startsWith("lane-"));
  const grandmaPosition = laneRows.findIndex((entry) => entry.id === "lane-b1") + 1;
  const rateRendered = entries.filter((entry) => entry.id.startsWith("rate-render-")).length;
  const rateLimited = entries.filter((entry) => entry.id.startsWith("rate-429-")).length;
  const rateDelivered = entries.filter((entry) => entry.id.startsWith("rate-deliver-")).length;
  const previewRows = entries.filter((entry) => entry.id.startsWith("preview-"));

  useEffect(() => {
    if (lanes || ink || typing || bulk || priority || opens || tone) return;
    if (connectionStatus !== "open" || posted.current) return;
    posted.current = true;

    void fetch("/api/card/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, sabotage, grinch }),
    })
      .then(async (response) => {
        if (response.ok) return;
        posted.current = false;
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        setStartError(body?.error ?? "Dave could not start the card.");
      })
      .catch(() => {
        posted.current = false;
        setStartError("Dave could not reach the workshop.");
      });
  }, [bulk, connectionStatus, grinch, ink, lanes, opens, priority, sabotage, sessionId, tone, typing]);

  useEffect(() => {
    if (!bulk || !bulkRun) return;
    if (connectionStatus !== "open" || posted.current) return;
    posted.current = true;
    void postCard(
      "/api/card/bulk",
      { sessionId, scenario: bulkRun },
      "The list would not leave his hand.",
    ).catch((cause: unknown) => {
      posted.current = false;
      setStartError(cause instanceof Error ? cause.message : "The list would not leave his hand.");
    });
  }, [bulk, bulkRun, connectionStatus, sessionId]);

  useEffect(() => {
    if (!priority || !priorityRun) return;
    if (connectionStatus !== "open" || posted.current) return;
    posted.current = true;
    void postCard(
      "/api/card/priority",
      { sessionId, scenario: priorityRun },
      "The line would not form.",
    ).catch((cause: unknown) => {
      posted.current = false;
      setStartError(cause instanceof Error ? cause.message : "The line would not form.");
    });
  }, [connectionStatus, priority, priorityRun, sessionId]);

  useEffect(() => {
    if (!opens || !opensRun) return;
    if (connectionStatus !== "open" || posted.current) return;
    posted.current = true;
    void postCard(
      "/api/card/opens",
      { sessionId, scenario: opensRun },
      "The opens never reached the warehouse.",
    ).catch((cause: unknown) => {
      posted.current = false;
      setStartError(cause instanceof Error ? cause.message : "The opens never reached the warehouse.");
    });
  }, [connectionStatus, opens, opensRun, sessionId]);

  useEffect(() => {
    if (!tone || !toneRun) return;
    if (connectionStatus !== "open" || posted.current) return;
    posted.current = true;
    void postCard(
      "/api/card/tone",
      { sessionId, scenario: toneRun },
      "The experiment did not start.",
    ).catch((cause: unknown) => {
      posted.current = false;
      setStartError(cause instanceof Error ? cause.message : "The experiment did not start.");
    });
  }, [connectionStatus, sessionId, tone, toneRun]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    list.scrollTop = list.scrollHeight;
  }, [entries.length]);

  async function walkOut() {
    setWalkingOut(true);
    setWalkError(null);
    try {
      await postCard("/api/card/walk-out", { sessionId }, "Dave could not find the door.");
      setWalkedOut(true);
    } catch (cause) {
      setWalkError(cause instanceof Error ? cause.message : "Dave could not find the door.");
    } finally {
      setWalkingOut(false);
    }
  }

  async function rewriteGreeting(draft: GreetingDraft) {
    setSendingDraft(true);
    setRewriteError(null);
    try {
      await postCard(
        "/api/card/greeting",
        greetingRequest(sessionId, draft, counters.hours),
        "The sentence would not leave his hand.",
      );
      setLatestDraft(draft);
    } catch (cause) {
      setRewriteError(
        cause instanceof Error ? cause.message : "The sentence would not leave his hand.",
      );
    } finally {
      setSendingDraft(false);
    }
  }

  async function runTyping(scenario: "typing-burst" | "typing-burst-before" | "two-cards") {
    setTypeScenario(scenario);
    setSendingType(true);
    setTypeError(null);
    try {
      await postCard("/api/card/type", { sessionId, scenario }, "Dave's fingers locked.");
    } catch (cause) {
      setTypeError(cause instanceof Error ? cause.message : "Dave's fingers locked.");
    } finally {
      setSendingType(false);
    }
  }

  async function sendKeystroke(cardId: string, prompt: string, quiet: "1" | "0") {
    try {
      await postCard("/api/card/type", { sessionId, cardId, prompt, quiet }, "The key did not land.");
    } catch (cause) {
      setTypeError(cause instanceof Error ? cause.message : "The key did not land.");
    }
  }

  async function rushTheDesk(mode: "throttled" | "open") {
    setRushMode(mode);
    setSendingRush(true);
    setRushError(null);
    try {
      await postCard(
        "/api/card/rate",
        { sessionId, mode },
        "The ink desk would not take the pile.",
      );
      setRushSent(true);
    } catch (cause) {
      setRushError(cause instanceof Error ? cause.message : "The ink desk would not take the pile.");
    } finally {
      setSendingRush(false);
    }
  }

  async function floodTheShop() {
    setSendingBurst(true);
    setBurstError(null);
    try {
      await postCard(
        "/api/card/burst",
        { sessionId, lane: laneMode },
        "The neighbor could not get the pile through the door.",
      );
      setBurstSent(true);
    } catch (cause) {
      setBurstError(
        cause instanceof Error ? cause.message : "The neighbor could not get the pile through the door.",
      );
    } finally {
      setSendingBurst(false);
    }
  }

  async function cancelCard() {
    setSendingCancel(true);
    setCancelError(null);
    try {
      await postCard(
        "/api/card/cancel",
        timedCard(sessionId, counters.hours),
        "The card would not leave his hand.",
      );
      setCancelSent(true);
    } catch (cause) {
      setCancelError(cause instanceof Error ? cause.message : "The card would not leave his hand.");
    } finally {
      setSendingCancel(false);
    }
  }

  async function cleanDrawer() {
    setSendingCleanup(true);
    setCleanupError(null);
    try {
      await postCard(
        "/api/card/cleanup",
        timedCard(sessionId, counters.hours),
        "The drawer would not open.",
      );
    } catch (cause) {
      setCleanupError(cause instanceof Error ? cause.message : "The drawer would not open.");
    } finally {
      setSendingCleanup(false);
    }
  }

  async function approveCard() {
    setSendingApproval(true);
    setApprovalError(null);
    try {
      await postCard("/api/card/approve", { cardId: sessionId }, "The yes would not leave his hand.");
      setApprovalSent(true);
    } catch (cause) {
      setApprovalError(cause instanceof Error ? cause.message : "The yes would not leave his hand.");
    } finally {
      setSendingApproval(false);
    }
  }

  async function returnVerdict(verdict: Verdict) {
    setSendingVerdict(true);
    setJuryError(null);
    try {
      await postCard("/api/card/jury", { sessionId, verdict }, "The bailiff tripped.");
      setVerdictSent(true);
    } catch (cause) {
      setJuryError(cause instanceof Error ? cause.message : "The bailiff tripped.");
    } finally {
      setSendingVerdict(false);
    }
  }

  const statusLabel = finished
    ? "Card finished"
    : connectionStatus === "open"
      ? "Live"
      : connectionStatus === "error"
        ? "Connection trouble"
        : "Connecting";

  return (
    <section className="sheet" aria-busy={!finished && entries.length === 0}>
      {sabotage ? (
        <p className="sabotage">
          Sabotage is on. This run fails on purpose, and the lawyer gets the
          timeline entry.
        </p>
      ) : null}
      {grinch ? (
        <p className="sabotage">
          The prompt mentions the Grinch. The card shop rejects it and tells
          the sender once.
        </p>
      ) : null}
      <div className="meters">
        <Meter
          label="Hours wasted"
          value={String(counters.hours)}
          hint="Dave-hours, not yours"
        />
        <ProgressMeter progress={counters.progress} />
      </div>
      <PrimitiveStrip
        lit={litPrimitives({
          entries,
          lanesDone: lanes && laneRows.length >= 21,
          inkDone: ink && rateDelivered > 0 && (rateDelivered >= 15 || rateLimited > 0),
          typingDone: typing && previewRows.length > 0,
          bulkDone: bulk && entries.some((entry) => entry.detail.includes("delivered to friend50@")),
          priorityDone: priority && entries.filter((entry) => entry.id.startsWith("line-")).length >= 22,
          opensDone: opens && entries.filter((entry) => entry.id.startsWith("warehouse-")).reduce((sum, entry) => sum + (Number(entry.id.split("-")[1]) || 0), 0) >= 120,
          toneDone: tone && entries.filter((entry) => entry.id.startsWith("tone-react-") && !entry.id.endsWith("-quiet")).length >= 40,
        })}
      />
      {lanes || ink || typing || bulk || priority || opens || tone ? null : (
        <StoryStage
          chapter={storyChapter({
            phase: latest?.phase,
            seal,
            mailed,
            awaitingJury,
            awaitingWalkout,
            awaitingApproval,
            holdingForDelivery,
            imageUrl,
          })}
          seal={keepsakeSeal({ seal, mailed, awaitingApproval, holdingForDelivery })}
        />
      )}
      <p className="sr-only" aria-live="polite">
        {latest
          ? `${latest.title} Hour ${latest.daveHours}. Card ${counters.progress} percent.`
          : "Dave has not started wasting time yet."}
      </p>
      <div className="stage">
        <Stationery
          progress={counters.progress}
          cardLine={cardLine}
          imageUrl={imageUrl}
          done={finished}
          mailed={mailed}
          seal={seal}
        />
        <div className="timeline-wrap">
          <div className="toolbar">
            <p className="live">
              <span className={connectionStatus === "open" ? "dot open" : "dot"} />
              {statusLabel}
            </p>
            <p className="session">{sessionId.slice(0, 8)}</p>
          </div>

          {awaitingJury ? (
            <div className="jury">
              <h2>The jury is out.</h2>
              <p>
                Twelve people are debating a ballpoint. You can end their
                suffering, or wait two real minutes and let it become a
                mistrial.
              </p>
              <div className="actions">
                <button
                  type="button"
                  className="choice"
                  disabled={sendingVerdict}
                  onClick={() => void returnVerdict("dave-wins")}
                >
                  Jury returns: Dave wins $3.50
                </button>
                <button
                  type="button"
                  className="choice"
                  disabled={sendingVerdict}
                  onClick={() => void returnVerdict("pen-co-wins")}
                >
                  Jury returns: Pen Co. wins
                </button>
              </div>
              {verdictSent ? (
                <p className="note">The bailiff is walking the verdict over.</p>
              ) : null}
              {juryError ? <p className="error">{juryError}</p> : null}
            </div>
          ) : null}

          {awaitingWalkout ? (
            <div className="prompt portrait">
              <h2>The painter is working.</h2>
              <p>
                Five Dave-hours in the chair, which is ten real seconds. Dave
                can walk out. The painting will not be finished. The eye will.
              </p>
              <div className="actions">
                <button
                  type="button"
                  className="choice"
                  disabled={walkingOut}
                  onClick={() => void walkOut()}
                >
                  Dave walks out
                </button>
              </div>
              {walkError ? <p className="error">{walkError}</p> : null}
            </div>
          ) : null}

          {awaitingRewrite ? (
            <div className="prompt rewrite">
              <h2>Rewrite the greeting.</h2>
              <p>
                Click as many as you like. Debounce keeps only the last one,
                after four quiet seconds. The others are discarded with feeling.
              </p>
              <div className="actions">
                {GREETING_DRAFTS.map((draftOption) => (
                  <button
                    key={draftOption}
                    type="button"
                    className="choice"
                    disabled={sendingDraft}
                    onClick={() => void rewriteGreeting(draftOption)}
                  >
                    {draftOption}
                  </button>
                ))}
              </div>
              {latestDraft ? (
                <p className="note">Latest click, not yet committed: {latestDraft}</p>
              ) : null}
              {rewriteError ? <p className="error">{rewriteError}</p> : null}
            </div>
          ) : null}

          {awaitingApproval ? (
            <div className="prompt approval">
              <h2>The draft is waiting.</h2>
              <p>
                The picture is done. Nothing goes to the porch until you say
                yes. Ignore this and the draft expires, and nothing is sent.
              </p>
              <div className="actions">
                <button
                  type="button"
                  className="choice"
                  disabled={sendingApproval}
                  onClick={() => void approveCard()}
                >
                  Approve the card
                </button>
              </div>
              {approvalSent ? <p className="note">The yes is on its way to the drawer.</p> : null}
              {approvalError ? <p className="error">{approvalError}</p> : null}
            </div>
          ) : null}

          {holdingForDelivery ? (
            <div className="prompt approval">
              <h2>The card is dated.</h2>
              <p>
                Dave is holding it until the delivery minute. Cancel it before
                then and nothing is mailed.
              </p>
              <div className="actions">
                <button
                  type="button"
                  className="choice"
                  disabled={sendingCancel}
                  onClick={() => void cancelCard()}
                >
                  Cancel the card
                </button>
              </div>
              {cancelError ? <p className="error">{cancelError}</p> : null}
            </div>
          ) : null}

          {lanes ? (
            <div className="prompt approval">
              <h2>Five slots in the shop.</h2>
              <p>
                The neighbor in 4B sends 20 cards at once. Grandma sends one
                card, two seconds later. With a lane, she is among the first
                six mailings. On one shared line, she waits until 13 or later.
              </p>
              <div className="actions">
                <button
                  type="button"
                  className="choice"
                  disabled={burstSent}
                  onClick={() => setLaneMode("keyed")}
                >
                  Each account gets a lane
                </button>
                <button
                  type="button"
                  className="choice"
                  disabled={burstSent}
                  onClick={() => setLaneMode("shared")}
                >
                  One shared line
                </button>
              </div>
              <p className="note">
                {laneMode === "keyed"
                  ? "Keyed: 5 slots total, 2 per account."
                  : "Shared: 5 slots, first come, first served."}
              </p>
              <div className="actions">
                <button
                  type="button"
                  className="primary"
                  disabled={sendingBurst || burstSent || connectionStatus !== "open"}
                  onClick={() => void floodTheShop()}
                >
                  The neighbor floods the shop
                </button>
              </div>
              {grandmaPosition > 0 ? (
                <p className="note" data-b1-position={grandmaPosition}>
                  Grandma&apos;s card b1 is delivery #{grandmaPosition} of {laneRows.length}.
                </p>
              ) : burstSent ? (
                <p className="note">The pile is in. Grandma&apos;s card has not been mailed yet.</p>
              ) : null}
              <LaneChart
                mailed={laneRows.map((entry) => entry.id.replace("lane-", ""))}
                rank={grandmaPosition}
              />
              {burstError ? <p className="error">{burstError}</p> : null}
            </div>
          ) : null}

          {ink ? (
            <div className="prompt approval">
              <h2>Five pictures per ten seconds.</h2>
              <p>
                Fifteen cards hit the ink desk at once. The desk allows 5 calls
                per 10 seconds. Throttle starts 4 renders per 10 seconds, just
                under that. Without it, the rest bounce off with a 429.
              </p>
              <div className="actions">
                <button
                  type="button"
                  className={rushMode === "throttled" ? "primary" : "choice"}
                  disabled={sendingRush || rushSent || connectionStatus !== "open"}
                  onClick={() => void rushTheDesk("throttled")}
                >
                  Throttle the ink
                </button>
                <button
                  type="button"
                  className={rushMode === "open" ? "primary" : "choice"}
                  disabled={sendingRush || rushSent || connectionStatus !== "open"}
                  onClick={() => void rushTheDesk("open")}
                >
                  Let them all rush
                </button>
              </div>
              <p className="note" data-rate-rendered={rateRendered} data-rate-limited={rateLimited} data-rate-delivered={rateDelivered}>
                Drew {rateRendered}. 429s {rateLimited}. Delivered {rateDelivered}.
              </p>
              <InkGauge rendered={rateRendered} limited={rateLimited} delivered={rateDelivered} />
              {rushError ? <p className="error">{rushError}</p> : null}
            </div>
          ) : null}

          {typing ? (
            <div className="prompt approval">
              <h2>Dave will not stop typing.</h2>
              <p>
                Eight edits, 300 milliseconds apart, grow into &quot;Merry Christmas
                from all of us&quot;. Debounce waits 3 quiet seconds per card, then
                bills the model once for the last sentence. Without it, every
                keystroke is a bill.
              </p>
              <div className="actions">
                <button
                  type="button"
                  className={typeScenario === "typing-burst" ? "primary" : "choice"}
                  disabled={sendingType || connectionStatus !== "open"}
                  onClick={() => void runTyping("typing-burst")}
                >
                  He keeps typing
                </button>
                <button
                  type="button"
                  className={typeScenario === "typing-burst-before" ? "primary" : "choice"}
                  disabled={sendingType || connectionStatus !== "open"}
                  onClick={() => void runTyping("typing-burst-before")}
                >
                  Every keystroke bills
                </button>
                <button
                  type="button"
                  className={typeScenario === "two-cards" ? "primary" : "choice"}
                  disabled={sendingType || connectionStatus !== "open"}
                  onClick={() => void runTyping("two-cards")}
                >
                  Two cards at once
                </button>
              </div>
              <label className="note">
                Card message
                <input
                  value={cardMessage}
                  onChange={(change) => {
                    const prompt = change.target.value;
                    setCardMessage(prompt);
                    void sendKeystroke("c1", prompt, "1");
                  }}
                />
              </label>
              <label className="note">
                Card message (no debounce)
                <input
                  value={cardMessageOpen}
                  onChange={(change) => {
                    const prompt = change.target.value;
                    setCardMessageOpen(prompt);
                    void sendKeystroke("c1", prompt, "0");
                  }}
                />
              </label>
              <p className="note" data-preview-bills={previewRows.length}>
                Bills {previewRows.length}.
                {previewRows.length > 0 ? ` Last: ${previewRows[previewRows.length - 1]?.detail}` : ""}
              </p>
              <TypingChart bills={previewRows.length} scenario={typeScenario} />
              {typeError ? <p className="error">{typeError}</p> : null}
            </div>
          ) : null}

          {bulk ? (
            <div className="prompt approval">
              <h2>One card, fifty friends.</h2>
              <p>
                Friend 25&apos;s envelope fails once. Fan-out retries only that
                friend. One big loop retries the whole list, so the first
                friends get the card again.
              </p>
              <div className="actions">
                <button
                  type="button"
                  className={bulkRun === "bulk-50" ? "primary" : "choice"}
                  disabled={connectionStatus !== "open"}
                  onClick={() => onBulkRun("bulk-50")}
                >
                  Fan it out
                </button>
                <button
                  type="button"
                  className={bulkRun === "bulk-50-before" ? "primary" : "choice"}
                  disabled={connectionStatus !== "open"}
                  onClick={() => onBulkRun("bulk-50-before")}
                >
                  One big loop
                </button>
              </div>
              <FriendLedger entries={entries} />
            </div>
          ) : null}

          {priority ? (
            <div className="prompt approval">
              <h2>Two desks, a long line.</h2>
              <p>
                Twenty free cards fill the queue. Two seconds later, p1 and p2
                arrive. They paid. Priority lets them jump about two minutes
                ahead. Without it, they wait at the back.
              </p>
              <div className="actions">
                <button
                  type="button"
                  className={priorityRun === "pro-arrives-late" ? "primary" : "choice"}
                  disabled={connectionStatus !== "open"}
                  onClick={() => onPriorityRun("pro-arrives-late")}
                >
                  Paying customers cut
                </button>
                <button
                  type="button"
                  className={priorityRun === "pro-arrives-late-before" ? "primary" : "choice"}
                  disabled={connectionStatus !== "open"}
                  onClick={() => onPriorityRun("pro-arrives-late-before")}
                >
                  They wait their turn
                </button>
              </div>
              <QueueLedger entries={entries} />
            </div>
          ) : null}

          {opens ? (
            <div className="prompt approval">
              <h2>The warehouse bills per write.</h2>
              <p>
                One hundred and twenty people open the card, in about two
                seconds. Batching waits for 5 opens, or five seconds, then
                writes that stack in one bill: about 24 bills. Without it,
                every peek is its own bill.
              </p>
              <div className="actions">
                <button
                  type="button"
                  className={opensRun === "opens-120" ? "primary" : "choice"}
                  disabled={connectionStatus !== "open"}
                  onClick={() => onOpensRun("opens-120")}
                >
                  Stack them, then bill
                </button>
                <button
                  type="button"
                  className={opensRun === "opens-120-before" ? "primary" : "choice"}
                  disabled={connectionStatus !== "open"}
                  onClick={() => onOpensRun("opens-120-before")}
                >
                  Bill every open
                </button>
              </div>
              <WarehouseLedger entries={entries} />
            </div>
          ) : null}

          {tone ? (
            <ToneDesk
              entries={entries}
              connectionStatus={connectionStatus}
              ran={toneRun === "experiment-40"}
              onRun={() => onToneRun("experiment-40")}
              onReact={(cardId, loved) => {
                void postCard(
                  "/api/card/tone",
                  { sessionId, cardId, loved },
                  "The reaction did not land.",
                ).catch((cause: unknown) => {
                  setStartError(cause instanceof Error ? cause.message : "The reaction did not land.");
                });
              }}
              onSimulate={(reactions) => {
                void postCard(
                  "/api/card/tone",
                  { sessionId, reactions },
                  "The reactions did not land.",
                ).catch((cause: unknown) => {
                  setStartError(cause instanceof Error ? cause.message : "The reactions did not land.");
                });
              }}
            />
          ) : null}

          {canClean ? (
            <div className="actions">
              <button
                type="button"
                className="choice"
                disabled={sendingCleanup}
                onClick={() => void cleanDrawer()}
              >
                Clean the drawer
              </button>
              {cleanupError ? <p className="error">{cleanupError}</p> : null}
            </div>
          ) : null}

          {bulk || priority || opens || tone ? null : entries.length === 0 ? (
            <p className="empty">
              {connectionStatus === "open"
                ? "Dave is clearing his throat."
                : "Opening the live timeline. If this sits here, the Inngest dev server is not running."}
            </p>
          ) : (
            <ol className="timeline" ref={listRef}>
              {entries.map((entry) => (
                <TimelineRow key={entry.id} entry={entry} />
              ))}
            </ol>
          )}

          {startError ? <p className="error">{startError}</p> : null}
          {error ? <p className="error">{error.message}</p> : null}

          {finished ? (
            <div className="actions">
              <button type="button" className="primary" onClick={onReset}>
                Dave starts another card
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function Meter({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="meter">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{hint}</small>
    </div>
  );
}

function ProgressMeter({ progress }: { progress: number }) {
  return (
    <div className="meter">
      <span>Card progress</span>
      <strong>{progress}%</strong>
      <div
        className="bar"
        role="progressbar"
        aria-label="Card progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
      >
        <span className="bar-fill" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}

function Stationery({
  progress,
  cardLine,
  imageUrl,
  done,
  mailed,
  seal,
}: {
  progress: number;
  cardLine: string;
  imageUrl: string;
  done: boolean;
  mailed: boolean;
  seal: "held" | "dated" | "sent" | "void" | undefined;
}) {
  const wax = waxLabel(done, mailed, seal);
  return (
    <article className={done ? "stationery done" : "stationery"}>
      <header>
        <span>Holiday card</span>
        <span className={wax.length > 4 ? "wax wax-long" : "wax"}>{wax}</span>
      </header>
      {imageUrl ? (
        // The renderer returns a keyless SVG data URL. The text on it is the
        // sentence write-text saved before the image API failed.
        // eslint-disable-next-line @next/next/no-img-element
        <img className="card-art" src={imageUrl} alt="The card the image API finally drew" />
      ) : null}
      <p className="card-copy">{draft(progress, cardLine)}</p>
      <p className="rules">
        {done
          ? "He did it. Do not ask how long it took. The number is on the ticket."
          : progress < 15
            ? "The card does not know it is about to be involved in litigation."
            : "Progress is a rumor. The hours are not."}
      </p>
    </article>
  );
}

function TimelineRow({ entry }: { entry: TimelineEntry }) {
  const delta = formatDelta(entry.hoursDelta, entry.progressDelta);
  return (
    <li className={`beat ${entry.phase}`}>
      <div className="when">Hour {entry.daveHours}</div>
      <div className="beat-main">
        <span className="emoji" aria-hidden="true">
          {entry.emoji}
        </span>
        <div>
          <div className="title-row">
            <h3>{entry.title}</h3>
            <span className={`badge ${badgeClass(entry.primitive)}`}>
              {entry.primitive}
            </span>
          </div>
          <p className="detail">{entry.detail}</p>
          {delta ? <p className="deltas">{delta}</p> : null}
        </div>
      </div>
    </li>
  );
}

function badgeClass(primitive: TimelineEntry["primitive"]): string {
  switch (primitive) {
    case "step.sleep":
      return "sleep";
    case "NonRetriableError":
      return "fail";
    case "onFailure":
      return "failure";
    case "step.invoke":
      return "invoke";
    case "step.waitForEvent":
      return "wait";
    case "cancelOn":
      return "cancel";
    case "throttle":
      return "throttle";
    case "debounce":
      return "debounce";
    case "concurrency":
      return "concurrency";
    case "fan-out":
      return "fanout";
    case "priority":
      return "priority";
    case "batch":
      return "batch";
    case "eval":
      return "eval";
    case "RetryAfterError":
      return "retry";
    default:
      return "";
  }
}

function ToneDesk({
  entries,
  connectionStatus,
  ran,
  onRun,
  onReact,
  onSimulate,
}: {
  entries: TimelineEntry[];
  connectionStatus: string;
  ran: boolean;
  onRun: () => void;
  onReact: (cardId: string, loved: boolean) => void;
  onSimulate: (reactions: { cardId: string; variant: "classic" | "warm" }[]) => void;
}) {
  const cards = useMemo(() => readTone(entries), [entries]);
  const cardsRef = useRef(cards);
  const simulateRef = useRef(onSimulate);
  const classic = cards.filter((card) => card.variant === "classic");
  const warm = cards.filter((card) => card.variant === "warm");
  const classicLoved = classic.filter((card) => card.reaction === "loved").length;
  const warmLoved = warm.filter((card) => card.reaction === "loved").length;
  const reactions = cards.filter((card) => card.reaction === "loved" || card.reaction === "meh").length;

  useEffect(() => {
    cardsRef.current = cards;
    simulateRef.current = onSimulate;
  }, [cards, onSimulate]);

  useEffect(() => {
    if (!ran || cards.length < 40) return;
    // Cloud scorers can still be spinning up when the fortieth card is delivered.
    // The first pass waits 6s. Passes at 8s and 16s resend only cards still waiting.
    const timers = [6000, 8000, 16000].map((delay) =>
      window.setTimeout(() => {
        const pending = cardsRef.current.filter((card) => card.reaction === null);
        if (pending.length === 0) return;
        simulateRef.current(
          pending.map((card) => ({ cardId: card.cardId, variant: card.variant })),
        );
      }, delay),
    );
    return () => {
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [cards.length, ran]);

  return (
    <div className="prompt approval">
      <h2>Two prompts, one question.</h2>
      <p>
        Dave rewrote the card to sound warmer and shipped it. Nobody wrote down
        which prompt each person got, so a smile later could not be credited.
        This time the two prompts split the pile, and each reaction scores the
        prompt that wrote the card. Warm is loved about 70% of the time here.
        Classic, about 40%.
      </p>
      <div className="actions">
        <button
          type="button"
          className={ran ? "primary" : "choice"}
          disabled={connectionStatus !== "open"}
          onClick={onRun}
        >
          Send forty cards
        </button>
      </div>
      <p
        className="note"
        data-tone-delivered={cards.length}
        data-tone-classic={classic.length}
        data-tone-warm={warm.length}
        data-tone-classic-loved={classicLoved}
        data-tone-warm-loved={warmLoved}
        data-tone-reactions={reactions}
      >
        {cards.length} delivered. Classic {classic.length}, loved {classicLoved}
        {classic.length > 0 ? ` (${Math.round((classicLoved / classic.length) * 100)}%)` : ""}. Warm{" "}
        {warm.length}, loved {warmLoved}
        {warm.length > 0 ? ` (${Math.round((warmLoved / warm.length) * 100)}%)` : ""}.
      </p>
      <LoveChart
        classicPct={classic.length > 0 ? Math.round((classicLoved / classic.length) * 100) : 0}
        warmPct={warm.length > 0 ? Math.round((warmLoved / warm.length) * 100) : 0}
      />
      <ReactionGrid cards={cards} />
      <ol className="ledger">
        {cards.map((card) => (
          <li key={card.cardId}>
            {card.cardId} {card.variant}
            {card.reaction === "loved" ? " loved it" : card.reaction === "meh" ? " shrugged" : " waiting"}
            {card.reaction === null ? (
              <>
                {" "}
                <button type="button" className="choice" onClick={() => onReact(card.cardId, true)}>
                  Loved it
                </button>
                <button type="button" className="choice" onClick={() => onReact(card.cardId, false)}>
                  Meh
                </button>
              </>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

function readTone(entries: TimelineEntry[]): {
  cardId: string;
  variant: "classic" | "warm";
  reaction: "loved" | "meh" | "quiet" | null;
}[] {
  const byId = new Map<
    string,
    { cardId: string; variant: "classic" | "warm"; reaction: "loved" | "meh" | "quiet" | null }
  >();
  for (const entry of entries) {
    const served = /^tone-(c\d+)-(classic|warm)$/.exec(entry.id);
    if (served) {
      const cardId = served[1] ?? "";
      const variant = served[2] === "warm" ? "warm" : "classic";
      const existing = byId.get(cardId);
      byId.set(cardId, { cardId, variant, reaction: existing?.reaction ?? null });
    }
    const reacted = /^tone-react-(c\d+)-(loved|meh|quiet)$/.exec(entry.id);
    if (reacted) {
      const cardId = reacted[1] ?? "";
      const reaction = reacted[2] === "loved" || reacted[2] === "meh" || reacted[2] === "quiet" ? reacted[2] : null;
      const existing = byId.get(cardId);
      if (existing) existing.reaction = reaction;
      else byId.set(cardId, { cardId, variant: "classic", reaction });
    }
  }
  return [...byId.values()].sort((left, right) => Number(left.cardId.slice(1)) - Number(right.cardId.slice(1)));
}

function WarehouseLedger({ entries }: { entries: TimelineEntry[] }) {
  const writes = entries
    .filter((entry) => entry.id.startsWith("warehouse-"))
    .map((entry) => Number(entry.id.split("-")[1]) || 0);
  const rows = writes.reduce((sum, count) => sum + count, 0);
  return (
    <div>
      <p className="note" data-warehouse-writes={writes.length} data-warehouse-rows={rows}>
        {writes.length} billed {writes.length === 1 ? "write" : "writes"}. {rows} opens recorded.
      </p>
      <BatchMeter writes={writes.length} rows={rows} />
      <ol className="ledger">
        {writes.map((count, index) => (
          <li key={`${count}-${index}`}>
            {index + 1}. {count} {count === 1 ? "row" : "rows"}, billed 1 write
          </li>
        ))}
      </ol>
    </div>
  );
}

function QueueLedger({ entries }: { entries: TimelineEntry[] }) {
  const order = entries
    .filter((entry) => entry.id.startsWith("line-"))
    .map((entry) => entry.id.replace("line-", ""));
  const position = (id: string) => {
    const index = order.indexOf(id);
    return index === -1 ? 0 : index + 1;
  };
  const p1 = position("p1");
  const p2 = position("p2");
  return (
    <div>
      <p className="note" data-p1-position={p1} data-p2-position={p2} data-line-total={order.length}>
        {order.length} mailed. p1 is #{p1 || "—"}. p2 is #{p2 || "—"}.
      </p>
      <QueueStrip order={order} />
      <ol className="ledger">
        {order.map((id, index) => (
          <li key={`${id}-${index}`} className={id === "p1" || id === "p2" ? "double" : undefined}>
            {index + 1}. {id}
          </li>
        ))}
      </ol>
    </div>
  );
}

function FriendLedger({ entries }: { entries: TimelineEntry[] }) {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    const match = entry.detail.match(/delivered to (\S+)/);
    if (!match) continue;
    const to = match[1].replace(/[.,]$/, "");
    if (!to.startsWith("friend")) continue;
    counts.set(to, (counts.get(to) ?? 0) + 1);
  }
  const friends = Array.from({ length: 50 }, (_, index) => `friend${index + 1}@example.com`);
  const delivered = friends.filter((friend) => (counts.get(friend) ?? 0) > 0).length;
  const twice = friends.filter((friend) => (counts.get(friend) ?? 0) > 1).length;
  return (
    <div>
      <p className="note" data-bulk-delivered={delivered} data-bulk-twice={twice}>
        {delivered} of 50 friends got the card. {twice} got it twice.
      </p>
      <EnvelopeGrid counts={counts} />
      <ol className="ledger">
        {friends.map((friend) => {
          const times = counts.get(friend) ?? 0;
          return (
            <li key={friend} className={times > 1 ? "double" : undefined}>
              {friend.replace("@example.com", "")} × {times}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function waxLabel(
  done: boolean,
  mailed: boolean,
  seal: "held" | "dated" | "sent" | "void" | undefined,
): string {
  if (seal === "void") return "VOID";
  if (seal === "sent" || mailed) return "SENT";
  if (seal === "dated") return "DATED";
  if (done || seal === "held") return "HELD";
  return "WIP";
}

function timedCard(sessionId: string, hoursWasted: number) {
  return { cardId: sessionId, sessionId, hoursWasted, sentAt: Date.now() };
}

function greetingRequest(sessionId: string, draft: string, hoursWasted: number) {
  return { sessionId, draft, hoursWasted, sentAt: Date.now() };
}

async function postCard(
  path: string,
  body: Record<string, unknown>,
  fallback: string,
): Promise<void> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(payload?.error ?? fallback);
  }
}

function draft(progress: number, cardLine: string): string {
  if (cardLine) return cardLine;
  if (progress < 8) return "Dear ______,\n\n";
  if (progress < 30) {
    return "Dear Grandma,\n\n(there is ink, and there is not yet a sentence)";
  }
  if (progress < 70) return "Dear Grandma,\n\nI am writing to say";
  if (progress < 100) return "Dear Grandma,\n\nI made you a card. I am still signing it.";
  return "Dear Grandma,\n\nI made you a card.\n\nLove, Dave";
}

function formatDelta(hours: number, progress: number): string | null {
  const parts: string[] = [];
  if (hours !== 0) parts.push(`${hours > 0 ? "+" : ""}${hours}h`);
  if (progress !== 0) parts.push(`card ${progress > 0 ? "+" : ""}${progress}%`);
  return parts.length > 0 ? parts.join(" · ") : null;
}

function readTimeline(
  messages: ReadonlyArray<{ kind?: string; topic?: string; data?: unknown }>,
): TimelineEntry[] {
  const entries: TimelineEntry[] = [];
  for (const message of messages) {
    if (message.kind === "run" || message.topic !== "timeline") continue;
    if (!isTimelineEntry(message.data)) continue;
    entries.push(message.data);
  }
  return entries;
}

function isTimelineEntry(value: unknown): value is TimelineEntry {
  if (!value || typeof value !== "object") return false;
  const entry = value as Partial<TimelineEntry>;
  return (
    typeof entry.id === "string" &&
    typeof entry.title === "string" &&
    typeof entry.emoji === "string" &&
    typeof entry.detail === "string" &&
    typeof entry.primitive === "string" &&
    typeof entry.daveHours === "number" &&
    typeof entry.cardProgress === "number" &&
    typeof entry.phase === "string" &&
    typeof entry.awaitingJury === "boolean"
  );
}

function readCounters(entries: TimelineEntry[]): { hours: number; progress: number } {
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const entry = entries[index];
    if (!entry.preserveCounters) {
      return { hours: entry.daveHours, progress: entry.cardProgress };
    }
  }
  return { hours: 0, progress: 0 };
}

async function fetchTimelineToken(sessionId: string) {
  const response = await fetch(
    `/api/realtime/token?sessionId=${encodeURIComponent(sessionId)}`,
  );
  if (!response.ok) {
    throw new Error("Could not open the live timeline.");
  }
  return response.json() as Promise<{ key: string; apiBaseUrl: string }>;
}
