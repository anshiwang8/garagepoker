"use client";

import { Settings2, X } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { forgetTable, useRecentTables } from "@/lib/recentTables";
import { AppearanceDialog } from "../table/Learn";
import { CardBack, PlayingCard } from "../table/PlayingCard";

const noSubscribe = () => () => {};

/** "12 min ago", "3 h ago": coarse on purpose. */
function ago(ms: number): string {
  const min = Math.max(0, Math.round(ms / 60_000));
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  return `${Math.round(min / 60)} h ago`;
}

/**
 * Tables opened in this browser in the last day: one tap back to your seat.
 * Nothing renders until the browser's list is read (no flash of an empty state).
 */
export function RecentTables() {
  // The clock is read on the client only, so server and client render the same.
  const now = useSyncExternalStore(noSubscribe, () => Math.floor(Date.now() / 60_000) * 60_000, () => null);
  const tables = useRecentTables(now);
  if (tables.length === 0 || now === null) return null;
  return (
    <section aria-labelledby="recent-title" className="flex flex-col gap-2.5">
      <h2 id="recent-title" className="text-[13px] font-medium text-ivory-400">
        Your tables
      </h2>
      <ul className="flex flex-col gap-1.5">
        {tables.map((t) => (
          <li key={t.id} className="group relative flex items-center rounded-[12px] bg-graphite-900/60 shadow-[inset_0_0_0_1px_rgb(255_255_255/.06)] transition-colors hover:bg-graphite-800">
            <Link href={`/t/${t.id}`} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-[12px] py-2 pl-3.5 pr-12">
              <span
                aria-hidden
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-felt text-[11px] font-semibold text-felt-text shadow-[inset_0_0_0_1.5px_#3a2619]"
              >
                {t.owner ? "★" : t.nickname ? t.nickname.slice(0, 1).toUpperCase() : "·"}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="tabular truncate text-[15px] text-ivory-50">{t.game}</span>
                <span className="truncate text-[12.5px] text-ivory-500">
                  {[t.owner ? "Your table" : t.nickname ? `Seated as ${t.nickname}` : "Watched", ago(now - t.at)].join(", ")}
                </span>
              </span>
              <span className="ml-auto shrink-0 text-[13px] font-medium text-ivory-200">Rejoin</span>
            </Link>
            <button
              type="button"
              onClick={() => forgetTable(t.id)}
              aria-label={`Remove ${t.game} from your tables`}
              className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[10px] text-ivory-600 opacity-70 transition-colors hover:bg-white/[.05] hover:text-ivory-100 group-hover:opacity-100"
            >
              <X size={15} strokeWidth={1.75} />
            </button>
          </li>
        ))}
      </ul>
      <p className="text-[12px] text-ivory-600">Kept in this browser only. Tables close after 12 hours with nobody at them.</p>
    </section>
  );
}

/** Appearance preferences (cloth, card backs, deck colours, motion), from the home page. */
export function PreferencesButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-11 items-center gap-2 rounded-[10px] px-3 text-[13px] text-ivory-400 transition-colors hover:bg-white/[.05] hover:text-ivory-100"
      >
        <Settings2 size={16} strokeWidth={1.75} aria-hidden />
        Appearance
      </button>
      {open && <AppearanceDialog onClose={() => setOpen(false)} />}
    </>
  );
}

/**
 * A small, quiet composition beside the wordmark: two hole cards resting on
 * a swatch of the cloth, drawn with the same components as the table (no
 * images to load). Follows the card-back and deck preferences.
 */
export function HeroCards() {
  return (
    <div aria-hidden className="relative h-[150px] w-[220px] select-none">
      <div
        className="absolute inset-x-2 bottom-0 top-8 rounded-[999px]"
        style={{
          background: "radial-gradient(ellipse at 50% 40%, var(--felt-hi), var(--felt-mid) 60%, var(--felt-lo))",
          boxShadow: "0 0 0 7px #33221a, 0 0 0 8px rgb(179 154 104 / .5), 0 24px 40px -16px rgb(0 0 0 / .8)",
        }}
      />
      <div className="absolute left-[46px] top-0" style={{ transform: "rotate(-9deg)", transformOrigin: "50% 100%" }}>
        <CardBack w={68} h={95} />
      </div>
      <div className="absolute left-[78px] top-[2px]" style={{ transform: "rotate(2deg)", transformOrigin: "50% 100%" }}>
        <PlayingCard card="As" w={68} h={95} />
      </div>
      <div className="absolute left-[110px] top-[8px]" style={{ transform: "rotate(12deg)", transformOrigin: "50% 100%" }}>
        <PlayingCard card="Kh" w={68} h={95} />
      </div>
    </div>
  );
}
