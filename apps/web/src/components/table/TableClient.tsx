"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatChips } from "@/lib/chips";
import { forgetTable, recentFrom, rememberTable } from "@/lib/recentTables";
import { tableExists } from "@/lib/server";
import { useServerNow, useTableSocket } from "@/lib/useTableSocket";
import { Monogram } from "./TopBar";
import { TableScreen } from "./TableScreen";
import { VARIANT_SHORT } from "./tableText";

/**
 * The live table: keeps the latest view the server sent and renders it. It
 * never computes game state itself.
 */
export function TableClient({ tableId }: { tableId: string }) {
  // Set once the server says this table doesn't exist.
  const [missing, setMissing] = useState<boolean | null>(null);
  const { view, connection, send, toasts, dismiss, clockOffset, commitments, replay, closeReplay, history, historyExport, clearExport } =
    useTableSocket(tableId, missing !== true);
  const now = useServerNow(clockOffset, !!view?.hand?.toAct || !!view?.hand?.ritOffer || !!view?.hand?.discard);

  // Can't connect before ever seeing the table: ask whether it exists at all,
  // so a dead link says so instead of "still trying" forever.
  const struggling = !view && (connection === "reconnecting" || connection === "unreachable");
  useEffect(() => {
    if (!struggling || missing !== null) return;
    let live = true;
    tableExists(tableId).then((exists) => {
      if (!live || exists === null) return;
      setMissing(!exists);
      if (!exists) forgetTable(tableId);
    });
    return () => {
      live = false;
    };
  }, [struggling, missing, tableId]);

  // Remember the table on this browser, for "Your tables" on the home page.
  const me = view && view.you.seat !== null ? view.seats[view.you.seat - 1] : null;
  const game = view
    ? `${VARIANT_SHORT[view.settings.variant]} ${formatChips(view.settings.smallBlind, view.settings.displayCents)}/${formatChips(view.settings.bigBlind, view.settings.displayCents)}`
    : null;
  const ended = view?.status === "ended";
  const blocked = !!view?.you.blocked;
  useEffect(() => {
    if (!view || !game) return;
    if (ended || blocked) forgetTable(view.tableId);
    else rememberTable(recentFrom(view, game, Date.now()));
    // Only when what's remembered changes, not on every view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view?.tableId, game, me?.nickname, view?.you.isOwner, ended, blocked]);

  if (!view) {
    if (missing) {
      return (
        <StateScreen
          title="This table isn't here"
          body="The link may be mistyped (codes are case-sensitive), or the table closed: tables close after 12 hours with nobody at them."
          actions={
            <>
              <Link href="/" className="flex min-h-12 items-center justify-center rounded-[12px] bg-ivory-100 px-5 font-semibold text-on-light">
                Start a new table
              </Link>
              <Link href="/#join-title" className="flex min-h-12 items-center justify-center rounded-[12px] px-5 font-medium text-ivory-200 shadow-[inset_0_0_0_1px_rgb(255_255_255/.1)]">
                Try another code
              </Link>
            </>
          }
        />
      );
    }
    if (connection === "unreachable") {
      return (
        <StateScreen
          title="Can't reach the table"
          body="Your connection or the game server isn't answering. We'll keep trying, and you'll be back at the table as soon as it answers."
          pending
          actions={
            <Link href="/" className="flex min-h-12 items-center justify-center rounded-[12px] px-5 font-medium text-ivory-200 shadow-[inset_0_0_0_1px_rgb(255_255_255/.1)]">
              Back to home
            </Link>
          }
        />
      );
    }
    return <TableSkeleton />;
  }

  return (
    <TableScreen
      view={view}
      send={send}
      now={now}
      connection={connection}
      toasts={toasts}
      dismiss={dismiss}
      seenCommitment={view.lastHand ? commitments[view.lastHand.number] : undefined}
      replay={replay}
      closeReplay={closeReplay}
      history={history}
      historyExport={historyExport}
      clearExport={clearExport}
    />
  );
}

/** A full-screen message for a table page that can't show a table. */
function StateScreen({ title, body, actions, pending = false }: { title: string; body: string; actions: React.ReactNode; pending?: boolean }) {
  return (
    <main className="table-room grain flex flex-1 flex-col items-center justify-center gap-5 p-6 text-center" role={pending ? "status" : "alert"}>
      <Monogram size={44} />
      <div className="flex max-w-sm flex-col gap-2">
        <h1 className="font-display text-[26px] font-medium tracking-[-0.01em] text-ivory-50">{title}</h1>
        <p className="text-[15px] leading-relaxed text-ivory-400">{body}</p>
      </div>
      {pending && (
        <span className="flex items-center gap-2 text-[13px] text-ivory-500">
          <span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-oxblood-400" />
          Retrying
        </span>
      )}
      <div className="flex flex-wrap justify-center gap-2">{actions}</div>
    </main>
  );
}

/**
 * Before the first view: the table's outline, without seats or numbers, so
 * nothing stale or made up is shown, and the page doesn't jump when it lands.
 */
function TableSkeleton() {
  return (
    <main className="table-page table-room grain flex flex-col" aria-busy="true">
      <div className="h-[60px] shrink-0" />
      <div className="relative min-h-0 flex-1">
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[999px] opacity-60"
          style={{
            width: "min(88vw, 1100px)",
            height: "min(62vh, 560px)",
            background: "radial-gradient(ellipse at 50% 50%, #22392e 0%, #172a21 60%, #10201a 100%)",
            boxShadow: "0 0 0 14px #2a1c13, 0 30px 60px -20px rgb(0 0 0 / .8)",
          }}
        />
        <div className="absolute inset-0 flex items-center justify-center" role="status">
          <span className="flex items-center gap-2 rounded-full bg-graphite-900/80 px-4 py-2 text-[13px] text-ivory-200 shadow-[inset_0_0_0_1px_rgb(255_255_255/.08)]">
            <span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-ivory-200" />
            Taking you to the table…
          </span>
        </div>
      </div>
      <div className="h-[92px] shrink-0" />
    </main>
  );
}
