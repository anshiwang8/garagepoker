"use client";

import type { ClientMessage, HistoryEntryView, ReplayView, TableView } from "@garagepoker/protocol";
import { MessageSquare, PanelRightClose } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useMediaQuery } from "@/lib/useMediaQuery";
import type { Connection, Toast } from "@/lib/useTableSocket";
import { Button, inputClass, Modal, YourTurnContext } from "../ui";
import { ActionZone } from "./ActionZone";
import { ChatPanel, unreadCount } from "./Chat";
import { downloadText, HandsPanel, RecapDialog, StatsPanel } from "./Session";
import { AppearanceDialog, HowToPlayDialog } from "./Learn";
import { Felt } from "./Felt";
import { HandResult } from "./HandResult";
import { LedgerDialog } from "./LedgerDialog";
import { LogDialog, LogLines, type OptionsItem, OptionsSheet } from "./OptionsSheet";
import { OwnerMenu } from "./OwnerMenu";
import { ReplayDialog } from "./ReplayDialog";
import { ApprovalPopup, RebuyDialog, SeatRequestDialog } from "./SeatDialogs";
import { countdownFor } from "./tableText";
import { readSound, TopBar } from "./TopBar";
import { playTurnChime, unlockAudioOnFirstGesture } from "@/lib/sound";

export type Send = (m: Exclude<ClientMessage, { type: "hello" }>) => void;

type Dialog =
  | { kind: "seat"; seat: number }
  | { kind: "options" }
  | { kind: "details" }
  | { kind: Exclude<OptionsItem, "replay"> }
  | { kind: "recap" }
  | null;

/**
 * The table page (SPEC §7): the top icon bar, the felt, and the bottom action
 * zone. Renders only the view it's given; every button sends a message.
 */
export function TableScreen({
  view,
  send,
  now,
  connection = "open",
  toasts = [],
  dismiss = () => {},
  seenCommitment,
  replay = null,
  closeReplay = () => {},
  history = null,
  historyExport = null,
  clearExport = () => {},
  initialRaising,
}: {
  view: TableView;
  send: Send;
  /** Server time, for countdowns. */
  now: number;
  connection?: Connection;
  toasts?: Toast[];
  dismiss?: (id: number) => void;
  seenCommitment?: string;
  replay?: ReplayView | null;
  closeReplay?: () => void;
  /** The session's hands, once fetched. */
  history?: HistoryEntryView[] | null;
  /** A history export waiting to be saved as a file. */
  historyExport?: string | null;
  clearExport?: () => void;
  /** Dev states only. */
  initialRaising?: boolean;
}) {
  const [dialog, setDialog] = useState<Dialog>(null);
  /** The final ledger opens by itself when the game ends; once closed it stays in Options. */
  const [finalLedgerClosed, setFinalLedgerClosed] = useState(false);
  const countdown = countdownFor(view, now);
  const canSit = view.you.seat === null && !view.you.request && view.status !== "ended";

  // Desktop: a collapsible sidebar for chat and the log (remembered per browser).
  const wide = useMediaQuery("(min-width: 1024px)");
  const [sidebarOpen, setSidebarOpen] = useState(() => readSidebarPref());
  const [tab, setTab] = useState<SideTab>("chat");
  const toggleSidebar = (open: boolean) => {
    markRead();
    setSidebarOpen(open);
    writeSidebarPref(open);
  };

  // Unread chat: counted while the chat isn't on screen; reading happens when it opens or closes.
  const lastChatId = view.chat?.length ? view.chat[view.chat.length - 1]!.id : 0;
  const [readId, setReadId] = useState(lastChatId);
  const markRead = () => setReadId(lastChatId);
  const chatVisible = (wide && sidebarOpen && tab === "chat") || dialog?.kind === "chat";
  const unread = view.chat && !chatVisible ? unreadCount(view, readId) : 0;
  const close = () => {
    if (dialog?.kind === "chat") markRead();
    setDialog(null);
  };

  // Your turn arrives: a soft chime if sound is on (the only sound GaragePoker makes).
  const myTurn = !!view.you.legal && !!view.hand;
  const turnKey = myTurn ? `${view.handNumber}:${view.hand?.street}` : null;
  useEffect(() => unlockAudioOnFirstGesture(), []);
  useEffect(() => {
    if (turnKey && readSound()) playTurnChime();
  }, [turnKey]);

  // A requested history export arrived: save it as a text file.
  useEffect(() => {
    if (!historyExport) return;
    downloadText(`garagepoker-${view.tableId}-hands.txt`, historyExport);
    clearExport();
  }, [historyExport, clearExport, view.tableId]);

  return (
    <YourTurnContext value={myTurn}>
    <div className="table-page table-room grain flex flex-col overflow-hidden">
      <TopBar view={view} send={send} onOptions={() => setDialog({ kind: "options" })} unread={unread > 0 && !wide} onChat={() => setDialog({ kind: "chat" })} />

      <div className="flex min-h-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
      {/* Felt: fills the height between the bars and shrinks when the raise panel opens. */}
      <main className="relative min-h-0 flex-1" aria-label="Table" aria-busy={connection !== "open"}>
        <div className={`absolute inset-0 transition-[opacity,filter] duration-300 ${connection !== "open" ? "opacity-55 saturate-[.35]" : ""}`}>
        <Felt
          view={view}
          countdown={countdown}
          canSit={canSit}
          onSit={(seat) => setDialog({ kind: "seat", seat })}
          onRabbit={() => view.lastHand && send({ type: "rabbitHunt", hand: view.lastHand.number })}
          onDetails={() => setDialog({ kind: "details" })}
        />
        </div>
        {connection !== "open" && <ConnectionBanner connection={connection} />}
      </main>

      {/* Bottom action zone. */}
      <section
        className={`relative flex shrink-0 items-end gap-4 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] min-h-[5.75rem] transition-opacity duration-200 sm:px-4 lg:px-6 ${connection !== "open" ? "opacity-60" : ""}`}
        aria-label="Actions"
      >
        {/* Phones: full width, in thumb reach. Desktop: centred under your seat. */}
        <div className="min-w-0 flex-1 lg:mx-auto lg:max-w-[38rem]">
          <ActionZone key={view.handNumber} view={view} send={send} now={now} initialRaising={initialRaising} />
        </div>
      </section>
      </div>

      {/* Desktop sidebar: chat and this hand's log; collapses to a tab on the right edge. */}
      {wide && sidebarOpen && (
        <aside className="fade-up flex w-80 shrink-0 flex-col border-l border-white/[.06] bg-graphite-900/85 xl:w-[22rem]" aria-label="Chat and log">
          <div className="flex items-center gap-1 px-2 pb-1 pt-2">
            <div className="flex items-center gap-1" role="tablist" aria-label="Side panel">
            {SIDE_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => {
                  if (tab === "chat") markRead();
                  setTab(t.id);
                }}
                className={`relative min-h-10 rounded-[8px] px-3 text-[13px] font-medium transition-colors ${tab === t.id ? "bg-white/[.07] text-ivory-50 shadow-[inset_0_0_0_1px_rgb(255_255_255/.06)]" : "text-ivory-500 hover:text-ivory-100"}`}
              >
                {t.label}
                {t.id === "chat" && tab !== "chat" && unreadCount(view, readId) > 0 && (
                  <span className="tabular ml-1.5 rounded-full bg-ivory-100 px-1.5 text-[11px] font-semibold text-on-light">{unreadCount(view, readId)}</span>
                )}
              </button>
            ))}
            </div>
            <button
              type="button"
              onClick={() => toggleSidebar(false)}
              aria-label="Hide sidebar"
              className="ml-auto flex h-10 w-10 items-center justify-center rounded-[8px] text-ivory-500 transition-colors hover:bg-white/5 hover:text-ivory-100"
            >
              <PanelRightClose size={18} aria-hidden />
            </button>
          </div>
          <div className="mx-3 h-px bg-white/[.06]" aria-hidden />
          <div className="flex min-h-0 flex-1 flex-col p-3" role="tabpanel">
            {tab === "chat" ? (
              view.chat ? (
                <ChatPanel view={view} send={send} />
              ) : (
                <p className="text-sm text-muted">{view.settings.chat ? "Chat isn't available to you here." : "The owner turned chat off."}</p>
              )
            ) : tab === "hands" ? (
              <HandsPanel view={view} send={send} history={history} />
            ) : tab === "stats" ? (
              <StatsPanel view={view} send={send} onRecap={() => setDialog({ kind: "recap" })} />
            ) : (
              <div className="min-h-0 flex-1 overflow-y-auto">
                <LogLines view={view} compact />
              </div>
            )}
          </div>
        </aside>
      )}
      </div>
      {wide && !sidebarOpen && (
        <button
          type="button"
          onClick={() => toggleSidebar(true)}
          aria-label={unread > 0 ? `Show chat (${unread} new)` : "Show chat and log"}
          className="fixed right-0 top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-1.5 rounded-l-[12px] bg-graphite-800 px-2.5 py-3.5 text-[11px] font-medium text-ivory-200 shadow-[inset_0_0_0_1px_rgb(255_255_255/.08),var(--shadow-2)] transition-colors hover:bg-graphite-700 hover:text-ivory-50"
        >
          <MessageSquare size={18} aria-hidden />
          {unread > 0 ? <span className="tabular rounded-full bg-ivory-100 px-1.5 font-semibold text-on-light">{unread}</span> : "Chat"}
        </button>
      )}

      {dialog?.kind === "options" && (
        <OptionsSheet
          view={view}
          unread={unread}
          onClose={close}
          onPick={(item) => {
            if (item === "replay") {
              close();
              send({ type: "getReplay" });
            } else setDialog({ kind: item });
          }}
        />
      )}
      {dialog?.kind === "seat" && <SeatRequestDialog view={view} seat={dialog.seat} send={send} onClose={close} />}
      {dialog?.kind === "rebuy" && <RebuyDialog view={view} send={send} onClose={close} />}
      {dialog?.kind === "ledger" && <LedgerDialog view={view} onClose={close} />}
      {dialog?.kind === "log" && <LogDialog view={view} onClose={close} />}
      {dialog?.kind === "hands" && (
        <Modal title="Hand history" onClose={close}>
          <div className="flex h-[min(65dvh,32rem)] flex-col">
            <HandsPanel view={view} send={send} history={history} />
          </div>
        </Modal>
      )}
      {dialog?.kind === "stats" && (
        <Modal title="Session stats" onClose={close}>
          <StatsPanel view={view} send={send} onRecap={() => setDialog({ kind: "recap" })} />
        </Modal>
      )}
      {dialog?.kind === "recap" && <RecapDialog view={view} onClose={close} />}
      {dialog?.kind === "howto" && <HowToPlayDialog view={view} onClose={close} />}
      {dialog?.kind === "appearance" && <AppearanceDialog onClose={close} />}
      {dialog?.kind === "chat" && (
        <Modal title="Chat" onClose={close}>
          <div className="flex h-[min(60dvh,28rem)] flex-col">
            <ChatPanel view={view} send={send} autoFocus={!wide} />
          </div>
        </Modal>
      )}
      {view.you.codeRequired && !view.you.blocked && <JoinCodeDialog send={send} />}
      {view.you.blocked && (
        <Modal title="Removed from this table">
          <p className="text-sm text-muted">The owner removed you from this table. You can&apos;t take a seat, chat or watch here.</p>
          <Link href="/" className="mt-4 inline-flex min-h-11 items-center rounded-[10px] bg-ivory-100 px-4 font-semibold text-on-light">
            Back to GaragePoker
          </Link>
        </Modal>
      )}
      {(dialog?.kind === "settings" || dialog?.kind === "players") && view.you.isOwner && (
        <OwnerMenu view={view} send={send} onClose={close} tab={dialog.kind} />
      )}
      {dialog?.kind === "details" && view.lastHand && (
        <Modal title={`Hand ${view.lastHand.number} result`} onClose={close}>
          <HandResult view={view} send={send} seenCommitment={seenCommitment} />
        </Modal>
      )}
      {/* Never over the action row: requests wait until you've acted. */}
      {view.you.isOwner && dialog?.kind !== "players" && !view.you.legal && <ApprovalPopup view={view} send={send} />}
      {view.status === "ended" && !dialog && !replay && !finalLedgerClosed && (
        <LedgerDialog view={view} onClose={() => setFinalLedgerClosed(true)} onRecap={() => setDialog({ kind: "recap" })} />
      )}
      {replay && <ReplayDialog key={replay.hand} replay={replay} displayCents={view.settings.displayCents} onClose={closeReplay} />}

      {/* Toasts: server errors and notices, announced to screen readers. */}
      <div
        className="pointer-events-none fixed inset-x-0 top-[calc(4.5rem+env(safe-area-inset-top))] z-50 flex flex-col items-center gap-2 px-3"
        role="status"
        aria-live="polite"
      >
        {view.you.notice && (
          <div className="fade-up pointer-events-auto rounded-[12px] bg-graphite-800 px-4 py-2.5 text-sm text-ivory-100 shadow-[inset_0_0_0_1px_rgb(201_171_108/.35),var(--shadow-3)]">{view.you.notice}</div>
        )}
        {toasts.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => dismiss(t.id)}
            className={`fade-up pointer-events-auto flex min-h-11 items-center gap-2 rounded-[12px] bg-graphite-800 px-4 py-2 text-left text-sm text-ivory-100 shadow-[var(--shadow-3)] ${
              t.tone === "error" ? "shadow-[inset_0_0_0_1px_rgb(224_113_107/.55),var(--shadow-3)]" : "shadow-[inset_0_0_0_1px_rgb(255_255_255/.08),var(--shadow-3)]"
            }`}
          >
            {t.tone === "error" && <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-oxblood-400" />}
            {t.tone === "error" && <span className="sr-only">Error: </span>}
            {t.message}
          </button>
        ))}
      </div>
    </div>
    </YourTurnContext>
  );
}

type SideTab = "chat" | "log" | "hands" | "stats";
const SIDE_TABS: { id: SideTab; label: string }[] = [
  { id: "chat", label: "Chat" },
  { id: "log", label: "Log" },
  { id: "hands", label: "Hands" },
  { id: "stats", label: "Stats" },
];

const SIDEBAR_KEY = "gp.sidebar";
function readSidebarPref(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_KEY) !== "closed";
  } catch {
    return true;
  }
}
function writeSidebarPref(open: boolean) {
  try {
    localStorage.setItem(SIDEBAR_KEY, open ? "open" : "closed");
  } catch {
    // Private mode: it just isn't remembered.
  }
}

/**
 * The connection, when it isn't open: honest about what's happening, and the
 * table under it is shown faded so nobody mistakes it for live.
 */
function ConnectionBanner({ connection }: { connection: Connection }) {
  const text =
    connection === "unreachable"
      ? "Can't reach the table. Check your connection; still trying…"
      : connection === "connecting"
        ? "Connecting…"
        : "Connection lost. Reconnecting…";
  return (
    <div className="pointer-events-none absolute inset-x-0 top-2 z-30 flex justify-center px-3" role="status" aria-live="polite">
      <span className="fade-up flex items-center gap-2 rounded-full bg-graphite-800/95 px-3.5 py-1.5 text-[13px] font-medium text-ivory-100 shadow-[inset_0_0_0_1px_rgb(224_113_107/.5),var(--shadow-3)]">
        <span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-oxblood-400" />
        {text}
      </span>
    </div>
  );
}

/** The table has a join code: ask for it before showing anything. */
function JoinCodeDialog({ send }: { send: Send }) {
  const [code, setCode] = useState("");
  return (
    <Modal title="This table needs a code">
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (code.trim()) send({ type: "enterJoinCode", code: code.trim() });
        }}
      >
        <p className="text-sm text-muted">Ask the person who sent you the link for the table&apos;s join code.</p>
        <input
          className={`${inputClass} min-h-11`}
          value={code}
          autoFocus
          maxLength={12}
          autoCapitalize="none"
          autoComplete="off"
          aria-label="Join code"
          placeholder="Join code"
          onChange={(e) => setCode(e.target.value)}
        />
        <Button type="submit" variant="primary" className="min-h-11" disabled={!code.trim()}>
          Enter
        </Button>
      </form>
    </Modal>
  );
}
