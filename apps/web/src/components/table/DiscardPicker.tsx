"use client";

import type { TableView } from "@garagepoker/protocol";
import { useState } from "react";
import { useSent } from "@/lib/useSent";
import { PlayingCard } from "./PlayingCard";
import type { Send } from "@/lib/useTableSocket";

/**
 * Pineapple: on the preflop, flop and turn everyone discards one card face
 * down, at the same time, before betting. If time runs out the server
 * discards your lowest card.
 */
export function DiscardPicker({ view, send, now }: { view: TableView; send: Send; now: number }) {
  const phase = view.hand?.discard;
  const me = view.you.seat;
  const cards = me !== null ? view.seats[me - 1]?.cards : null;
  const [picked, setPicked] = useState<string | null>(null);
  const seq = view.hand?.log.length ?? 0;
  const [sent, markSent] = useSent(`${view.handNumber}:${seq}`);
  if (!phase || me === null || !cards) return null;

  const seconds = Math.max(0, Math.ceil((phase.deadline - now) / 1000));
  if (!phase.seats.includes(me)) {
    const waiting = phase.seats.map((s) => view.seats[s - 1]?.nickname ?? `Seat ${s}`);
    return (
      <p className="text-center text-sm text-ivory-400" role="status">
        Waiting for {waiting.join(", ")} to discard… <span className="tabular">{seconds}s</span>
      </p>
    );
  }

  const choice = picked && cards.includes(picked) ? picked : null;
  return (
    <div className="ml-auto flex w-full max-w-[34rem] flex-col gap-1.5" role="group" aria-label="Discard a card">
      <div className="flex items-center justify-between text-[12.5px] text-ivory-400">
        <span>Pick a card to discard. Your lowest goes if time runs out.</span>
        <span className="tabular font-semibold text-brass-soft">{seconds}s</span>
      </div>
      <div className="flex items-end gap-2">
        <div className="flex flex-1 justify-center gap-1.5">
          {cards.map((card) =>
            card ? (
              <button
                key={card}
                type="button"
                aria-pressed={choice === card}
                aria-label={`Discard ${card}`}
                onClick={() => setPicked(card)}
                className={`rounded-[6px] transition-transform duration-150 ${choice === card ? "-translate-y-2 ring-2 ring-oxblood-400 ring-offset-2 ring-offset-ink" : "hover:-translate-y-0.5"}`}
              >
                <PlayingCard card={card} w={44} h={62} dim={choice !== null && choice !== card} />
              </button>
            ) : null,
          )}
        </div>
        <button
          type="button"
          disabled={!choice || sent}
          onClick={() => {
            if (!choice || sent) return;
            markSent();
            send({ type: "discard", hand: view.handNumber, seq, card: choice });
            setPicked(null);
          }}
          className="min-h-14 w-28 shrink-0 rounded-[12px] border border-oxblood-600/70 bg-graphite-900 font-semibold text-oxblood-400 transition-colors hover:bg-oxblood-700/25 active:bg-oxblood-600 active:text-white disabled:opacity-30"
        >
          Discard
        </button>
      </div>
    </div>
  );
}
