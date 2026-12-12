"use client";

import type { TableView } from "@garagepoker/protocol";
import { useSent } from "@/lib/useSent";
import { Button } from "../ui";
import type { Send } from "@/lib/useTableSocket";

/**
 * SPEC §2.7: when run it twice is offered, everyone in the pot gets 5 s to
 * accept. Any decline, or no answer in time, means it runs once. Shown to
 * everyone; only players in the pot who haven't accepted get the buttons.
 */
export function RunItTwicePrompt({ view, send, now }: { view: TableView; send: Send; now: number }) {
  const offer = view.hand?.ritOffer;
  // Answers are logged, so the log length moves on once the server has ours.
  const [sent, markSent] = useSent(`${view.handNumber}:${view.hand?.log.length ?? 0}`);
  if (!offer) return null;
  const seconds = Math.max(0, Math.ceil((offer.deadline - now) / 1000));
  const me = view.you.seat;
  const mustAnswer = me !== null && offer.seats.includes(me) && !offer.accepted.includes(me);
  const waitingOn = offer.seats
    .filter((s) => !offer.accepted.includes(s))
    .map((s) => view.seats[s - 1]?.nickname ?? `Seat ${s}`);
  const answer = (accept: boolean) => {
    if (sent) return;
    markSent();
    send({ type: "runItTwice", hand: view.handNumber, accept });
  };

  return (
    <div role="alertdialog" aria-label="Run it twice?" className="fade-up ml-auto w-full max-w-[34rem] rounded-[14px] bg-graphite-850 px-4 py-3 shadow-[inset_0_0_0_1px_rgb(201_171_108/.4),var(--shadow-2)]">
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-[18px] font-medium text-ivory-50">Run it twice?</span>
        <span className="tabular text-sm font-semibold text-brass-soft" aria-label={`${seconds} seconds left`}>
          {seconds}s
        </span>
      </div>
      <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-brass transition-[width] duration-200 ease-linear"
          style={{ width: `${Math.min(100, (Math.max(0, offer.deadline - now) / 5000) * 100)}%` }}
        />
      </div>
      {mustAnswer ? (
        <div className="mt-2 flex gap-2">
          <Button className="min-h-12 flex-1 py-2.5" disabled={sent} onClick={() => answer(false)}>
            No, once
          </Button>
          <Button variant="primary" className="min-h-12 flex-1 py-2.5" disabled={sent} onClick={() => answer(true)}>
            Yes, twice
          </Button>
        </div>
      ) : (
        <p className="mt-2 text-xs text-ivory-500">
          Waiting for {waitingOn.join(", ")}. Any “no”, or no answer, runs it once.
        </p>
      )}
    </div>
  );
}
