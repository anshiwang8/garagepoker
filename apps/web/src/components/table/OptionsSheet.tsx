"use client";

import { shortHash, type LogEntryView, type TableView } from "@garagepoker/protocol";
import {
  BookText,
  ChartNoAxesColumn,
  ChevronRight,
  CirclePlus,
  GraduationCap,
  History,
  Link2,
  ListOrdered,
  MessageSquare,
  Palette,
  ScrollText,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { copyText, Modal } from "../ui";
import { actionText } from "./Seat";
import { showingResult } from "./tableText";

export type OptionsItem =
  | "chat"
  | "ledger"
  | "replay"
  | "hands"
  | "stats"
  | "log"
  | "rebuy"
  | "settings"
  | "players"
  | "howto"
  | "appearance";

/** The Options sheet (SPEC §7): everything that isn't on the table itself. */
export function OptionsSheet({
  view,
  onPick,
  onClose,
  unread = 0,
}: {
  view: TableView;
  onPick: (item: OptionsItem) => void;
  onClose: () => void;
  /** Unread chat messages. */
  unread?: number;
}) {
  const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");
  const me = view.you.seat !== null ? view.seats[view.you.seat - 1] : null;
  const live = view.status !== "ended";
  const requests = view.requests?.length ?? 0;
  const facts = [
    view.handNumber > 0 && `Hand ${view.handNumber}`,
    view.hand?.commitment && `deck ${shortHash(view.hand.commitment)}`,
    view.spectators > 0 && `${view.spectators} watching`,
  ].filter(Boolean);

  return (
    <Modal title="Options" onClose={onClose}>
      <div className="-mx-2 flex flex-col gap-4">
        {view.you.isOwner && live && (
          <Group title="Host" host>
            <Row icon={<Users size={18} />} onClick={() => onPick("players")} note={requests > 0 ? `${requests} waiting` : undefined}>
              Players and seats
            </Row>
            <Row icon={<SlidersHorizontal size={18} />} onClick={() => onPick("settings")}>
              Table settings
            </Row>
          </Group>
        )}
        <Group title="Session">
          {view.chat && (
            <Row icon={<MessageSquare size={18} />} onClick={() => onPick("chat")} note={unread > 0 ? `${unread} new` : undefined}>
              Chat
            </Row>
          )}
          <Row icon={<BookText size={18} />} onClick={() => onPick("ledger")}>
            Ledger
          </Row>
          {me && live && view.settings.rebuys && (
            <Row icon={<CirclePlus size={18} />} onClick={() => onPick("rebuy")}>
              Rebuy
            </Row>
          )}
          {view.session && view.session.hands > 0 && (
            <Row icon={<ChartNoAxesColumn size={18} />} onClick={() => onPick("stats")}>
              Session stats
            </Row>
          )}
        </Group>
        {!view.you.watchBlocked && (
          <Group title="Hands">
            {view.handNumber > 0 && (
              <Row icon={<History size={18} />} onClick={() => onPick("replay")}>
                Replay last hand
              </Row>
            )}
            {view.handNumber > 0 && (
              <Row icon={<ListOrdered size={18} />} onClick={() => onPick("hands")}>
                Hand history
              </Row>
            )}
            <Row icon={<ScrollText size={18} />} onClick={() => onPick("log")}>
              This hand&apos;s log
            </Row>
          </Group>
        )}
        <Group title="Table">
          <Row
            icon={<Link2 size={18} />}
            onClick={async () => {
              setCopied((await copyText(window.location.href)) ? "copied" : "failed");
              setTimeout(() => setCopied("idle"), 1500);
            }}
            note={copied === "copied" ? "Copied" : copied === "failed" ? "Couldn't copy: use the address bar" : undefined}
          >
            Copy table link
          </Row>
          <Row icon={<GraduationCap size={18} />} onClick={() => onPick("howto")}>
            How to play
          </Row>
          <Row icon={<Palette size={18} />} onClick={() => onPick("appearance")}>
            Appearance
          </Row>
        </Group>
      </div>
      {facts.length > 0 && <p className="tabular mt-4 text-center text-[11.5px] text-ivory-600">{facts.join(" · ")}</p>}
    </Modal>
  );
}

/** A titled group of rows; the host's group is marked in brass. */
function Group({ title, host = false, children }: { title: string; host?: boolean; children: ReactNode }) {
  return (
    <section className="flex flex-col" aria-label={title}>
      <h3 className={`px-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.14em] ${host ? "text-brass" : "text-ivory-600"}`}>{title}</h3>
      <div className="flex flex-col">{children}</div>
    </section>
  );
}

function Row({ onClick, note, icon, children }: { onClick: () => void; note?: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-12 items-center gap-3 rounded-[10px] px-2 text-left text-[15px] text-ivory-100 transition-colors hover:bg-white/[.05]"
    >
      {icon && (
        <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-white/[.05] text-ivory-400">
          {icon}
        </span>
      )}
      <span className="flex-1">{children}</span>
      {note && <span className="text-[13px] font-medium text-brass-soft">{note}</span>}
      <ChevronRight size={16} className="text-ivory-600" aria-hidden />
    </button>
  );
}

const STREETS: Record<string, string> = { preflop: "Preflop", flop: "Flop", turn: "Turn", river: "River", complete: "" };

/** This hand's actions (or the last hand's, until the next deal), one per line with a line per street. */
export function handLog(view: TableView): { number: number; log: LogEntryView[] } | null {
  if (view.hand) return { number: view.handNumber, log: view.hand.log ?? [] };
  if (showingResult(view)) return { number: view.lastHand.number, log: view.lastHand.log ?? [] };
  return null;
}

export function LogLines({ view, compact = false }: { view: TableView; compact?: boolean }) {
  const current = handLog(view);
  const end = useRef<HTMLLIElement>(null);
  const count = current?.log.length ?? 0;
  useEffect(() => {
    if (compact) end.current?.scrollIntoView({ block: "nearest" });
  }, [compact, count]);
  if (!current || current.log.length === 0) return <p className="text-sm text-muted">No actions yet.</p>;
  const dc = view.settings.displayCents;
  const name = (seat: number) => view.seats[seat - 1]?.nickname ?? `Seat ${seat}`;
  const items: ReactNode[] = [];
  let street = "";
  current.log.forEach((e, i) => {
    if (e.street !== street && STREETS[e.street]) {
      street = e.street;
      items.push(
        <li key={`s${i}`} className={`font-semibold uppercase tracking-[0.14em] text-ivory-600 ${compact ? "pt-1.5 text-[10px]" : "pt-3 text-[11px]"}`}>
          {STREETS[e.street]}
        </li>,
      );
    }
    items.push(
      <li key={i} className="tabular">
        <span className="font-semibold">{name(e.seat)}</span>: {actionText({ type: e.type, amount: e.amount, to: e.to }, dc)}
        {e.allIn ? " (all in)" : ""}
      </li>,
    );
  });
  return (
    <ol className={compact ? "text-xs leading-snug" : "flex flex-col gap-0.5 text-sm"} aria-label={`Hand ${current.number} log`}>
      {items}
      <li ref={end} aria-hidden />
    </ol>
  );
}

export function LogDialog({ view, onClose }: { view: TableView; onClose: () => void }) {
  const current = handLog(view);
  return (
    <Modal title={current ? `Hand ${current.number} log` : "Log"} onClose={onClose}>
      <LogLines view={view} />
    </Modal>
  );
}
