import type { SeatView } from "@garagepoker/protocol";
import type { CSSProperties } from "react";
import { formatChips } from "@/lib/chips";

export function actionText(a: NonNullable<SeatView["lastAction"]>, displayCents: boolean): string {
  const amt = (n: number) => formatChips(n, displayCents);
  switch (a.type) {
    case "fold":
      return "Fold";
    case "check":
      return "Check";
    case "call":
      return `Call ${amt(a.amount)}`;
    case "bet":
      return `Bet ${amt(a.to ?? a.amount)}`;
    case "raise":
      return `Raise to ${amt(a.to ?? a.amount)}`;
    case "smallBlind":
      return "Small blind";
    case "bigBlind":
      return "Big blind";
    case "straddle":
      return "Straddle";
    case "post":
      return "Posted BB";
    case "ante":
      return "Ante";
    case "uncalled":
      return "Returned";
    case "ritAccept":
      return "Run it twice: yes";
    case "ritDecline":
      return "Run it twice: no";
    case "discard":
      return "Discarded";
  }
}

export interface Countdown {
  /** 0..1 of the decision time (or time bank) left. */
  fraction: number;
  seconds: number;
  inBank: boolean;
  /** Ms since the time bank started (0 before). */
  bankElapsed: number;
}

/** SPEC §7 tag colours by strength tier, from the high half of a label like "Flush / 8-6 low". */
export function tagColor(label: string): string {
  const l = label.split(" / ")[0]!.toLowerCase();
  if (/four of a kind|straight flush|royal/.test(l)) return "bg-tier-4 text-ivory-50";
  if (/straight|flush|full house/.test(l)) return "bg-tier-3 text-ivory-50";
  if (/two pair|three of a kind/.test(l)) return "bg-tier-2 text-ivory-50";
  return "bg-tier-1 text-ivory-50";
}

/** Shorter names for opponents' tags on a phone: "Trips", "Quads"; no "no low". */
export function shortLabel(label: string): string {
  return label
    .replace(/three of a kind/i, "Trips")
    .replace(/four of a kind/i, "Quads")
    .replace(/straight flush/i, "Str. flush")
    .replace(/ \/ no low$/i, "");
}

/** "Flush / 8-6 low" → "FLUSH · 8-6 LOW" (uppercased by CSS). */
const tagText = (label: string) => label.replace(" / ", " · ");

/**
 * Hand-strength tags, one per board: "B1 PAIR" over "B2 TWO PAIR" with a
 * double board. Only ever given your own labels, or hands shown at showdown.
 */
export function HandTags({ labels, font, short = false }: { labels: string[]; font: number; short?: boolean }) {
  return (
    <div className="flex flex-col items-center" style={{ gap: font * 0.2 }} data-box="tags">
      {labels.map((raw, b) => {
        const label = short ? shortLabel(raw) : raw;
        return (
          <span
            key={b}
            className={`whitespace-nowrap rounded-[4px] font-semibold uppercase leading-none tracking-[0.06em] shadow-[0_0_0_1px_rgb(255_255_255/.08),0_2px_6px_rgb(0_0_0/.5)] ${tagColor(label)}`}
            style={{ fontSize: font, padding: `${font * 0.3}px ${font * 0.5}px` }}
          >
            {labels.length > 1 && <span className="opacity-75">B{b + 1} </span>}
            {tagText(label)}
          </span>
        );
      })}
    </div>
  );
}

/** Timer colour: green, then yellow, then red; purple in the time bank. */
function timerColor(c: Countdown): string {
  if (c.inBank) return "var(--color-bank)";
  if (c.fraction > 0.5) return "var(--color-timer-ok)";
  if (c.fraction > 0.2) return "var(--color-timer-warn)";
  return "var(--color-timer-low)";
}

/**
 * A seat's name plate: name (★ owner) and stack, on graphite. While it's
 * their turn the plate turns ivory, with the timer along the bottom edge; a
 * brass glow for winners. States show as one small corner tag at a time.
 */
export function NamePlate({
  seat,
  w,
  h,
  nameFont,
  stackFont,
  displayCents,
  countdown,
  winner,
  net,
  dim,
  tag,
  bannerSide = "right",
  style,
}: {
  seat: SeatView;
  w: number;
  h: number;
  nameFont: number;
  stackFont: number;
  displayCents: boolean;
  /** Set while it's this seat's turn. */
  countdown: Countdown | null;
  winner: boolean;
  /** Net for the last hand (shown after it). */
  net: number | null;
  dim: boolean;
  /** A small uppercase tag on the top-right corner: "AWAY", "ALL IN", "CHECK"… */
  tag: { text: string; tone: "danger" | "muted" | "info" } | null;
  /** Which side of the plate the "EXTRA TIME" banner goes (towards the felt). */
  bannerSide?: "left" | "right";
  style?: CSSProperties;
}) {
  const active = !!countdown;
  // Narrow plates (full tables on a phone): the net goes on the top-left corner instead.
  const netCorner = w < 110;
  const netText = net !== null && net !== 0 ? `${net > 0 ? "+" : "−"}${formatChips(Math.abs(net), displayCents)}` : null;
  const extraTime = countdown?.inBank && countdown.bankElapsed < 2000;
  const narrow = w < 100;
  const label = [
    seat.nickname,
    seat.isOwner ? "table owner" : null,
    `${formatChips(seat.stack, displayCents)} chips`,
    tag?.text,
    active ? `to act, ${countdown!.seconds} seconds` : null,
    winner ? "won the last hand" : null,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <div
      data-box="plate"
      data-seat={seat.seat}
      data-active={active || undefined}
      aria-label={label}
      className={`absolute flex flex-col justify-center rounded-[10px] transition-[background-color,color,box-shadow,opacity,filter] duration-200 ${
        active
          ? "turn-arrive bg-ivory-100 text-on-light shadow-[0_0_0_1px_rgb(255_255_255/.6),var(--shadow-2)]"
          : "bg-graphite-850/95 text-text shadow-[inset_0_1px_0_rgb(255_255_255/.05),0_0_0_1px_rgb(255_255_255/.07),var(--shadow-2)]"
      } ${winner && !active ? "winner-glow" : ""}`}
      style={{
        width: w,
        height: h,
        padding: `0 ${Math.max(7, w * 0.075)}px`,
        opacity: dim ? 0.48 : 1,
        filter: dim ? "saturate(.4)" : undefined,
        ...style,
      }}
    >
      <div
        className={`truncate font-medium leading-tight ${active ? "text-graphite-700" : "text-ivory-400"}`}
        style={{ fontSize: nameFont, fontStretch: narrow ? "88%" : undefined }}
        title={seat.nickname}
      >
        {seat.isOwner && (
          <span aria-hidden className={active ? "text-brass-600" : "text-brass"}>
            ★{" "}
          </span>
        )}
        {seat.nickname}
      </div>
      <div className="flex min-w-0 items-baseline gap-1.5 leading-tight">
        <span className="tabular shrink-0 font-semibold tracking-[-0.01em]" style={{ fontSize: stackFont }}>
          {formatChips(seat.stack, displayCents)}
        </span>
        {netText && !netCorner && net !== null && (
          <span
            data-box="net"
            className={`tabular min-w-0 truncate font-semibold ${net > 0 ? (active ? "text-ok-deep" : "text-act-text") : active ? "text-alert-deep" : "text-danger-text"}`}
            style={{ fontSize: Math.max(10, stackFont * 0.74) }}
          >
            {netText}
          </span>
        )}
      </div>
      {netText && netCorner && net !== null && (
        <span
          data-box="net"
          className={`tabular absolute whitespace-nowrap rounded-[4px] px-1 font-semibold leading-[1.45] shadow ${net > 0 ? "bg-sage-700 text-white" : "bg-oxblood-600 text-white"}`}
          style={{ fontSize: Math.max(9, nameFont * 0.8), left: -4, top: -Math.max(7, nameFont * 0.6) }}
        >
          {netText}
        </span>
      )}
      {tag && (
        <span
          className={`absolute whitespace-nowrap rounded-[4px] px-1.5 font-semibold uppercase leading-[1.5] tracking-[0.06em] shadow-[0_1px_3px_rgb(0_0_0/.5)] ${
            tag.tone === "danger" ? "bg-oxblood-600 text-white" : tag.tone === "info" ? "bg-ivory-200 text-on-light" : "bg-graphite-600 text-ivory-100"
          }`}
          style={{ fontSize: Math.max(9, nameFont * 0.7), right: -4, top: -Math.max(7, nameFont * 0.58) }}
        >
          {tag.text}
        </span>
      )}
      {countdown && (
        <div className="absolute inset-x-[6px] bottom-[3px] h-[3px] overflow-hidden rounded-full bg-black/10" role="timer" aria-label={`${countdown.seconds} seconds left`}>
          <div
            className="h-full rounded-full transition-[width] duration-200 ease-linear"
            style={{ width: `${Math.max(0, Math.min(1, countdown.fraction)) * 100}%`, background: timerColor(countdown) }}
          />
        </div>
      )}
      {extraTime && (
        <span
          className={`fade-up absolute top-1/2 -translate-y-1/2 whitespace-nowrap rounded-[4px] bg-bank-deep px-1.5 font-semibold uppercase leading-[1.5] tracking-[0.06em] text-white shadow ${
            bannerSide === "right" ? "left-[calc(100%+6px)]" : "right-[calc(100%+6px)]"
          }`}
          style={{ fontSize: Math.max(9, nameFont * 0.72) }}
        >
          Extra time
        </span>
      )}
    </div>
  );
}

/** This street's bet, on the felt between the player and the pot: an ivory pill with a chip mark. */
export function BetChip({ amount, displayCents, h, font, style }: { amount: number; displayCents: boolean; h: number; font: number; style?: CSSProperties }) {
  return (
    <span
      data-box="bet"
      key={amount}
      className="settle-in tabular absolute flex items-center whitespace-nowrap rounded-full bg-ivory-100 font-semibold text-on-light shadow-[0_2px_6px_rgb(0_0_0/.45),inset_0_-1px_0_rgb(0_0_0/.12)]"
      style={{ height: h, fontSize: font, padding: `0 ${h * 0.42}px 0 ${h * 0.14}px`, gap: h * 0.24, ...style }}
    >
      <span
        aria-hidden
        className="shrink-0 rounded-full"
        style={{
          width: h * 0.7,
          height: h * 0.7,
          background: `radial-gradient(circle, var(--color-ivory-100) 0 30%, var(--color-oxblood-600) 31% 58%, transparent 59%), repeating-conic-gradient(var(--color-oxblood-600) 0 30deg, var(--color-ivory-200) 30deg 45deg)`,
          boxShadow: "inset 0 0 0 1px rgb(0 0 0 / .25)",
        }}
      />
      {formatChips(amount, displayCents)}
    </span>
  );
}

export function DealerButton({ size, style }: { size: number; style?: CSSProperties }) {
  return (
    <span
      data-box="dealer"
      role="img"
      aria-label="Dealer button"
      className="dealer-button font-display absolute flex items-center justify-center rounded-full font-semibold text-on-light"
      style={{ width: size, height: size, fontSize: size * 0.52, lineHeight: 1, transition: "left 320ms var(--ease-out), top 320ms var(--ease-out)", ...style }}
    >
      D
    </span>
  );
}

/** An empty seat, for people without one: a ruled "Sit" circle with the seat number. */
export function SitButton({ number, size, onSit, style }: { number: number; size: number; onSit: () => void; style?: CSSProperties }) {
  return (
    <button
      type="button"
      onClick={onSit}
      data-box="sit"
      className="group absolute flex flex-col items-center justify-center rounded-full border border-dashed border-ivory-200/45 bg-graphite-950/45 text-ivory-100 transition-colors duration-150 hover:border-ivory-100 hover:bg-ivory-100/10"
      style={{ width: size, height: size, ...style }}
    >
      <span className="font-semibold leading-none" style={{ fontSize: Math.max(12, size * 0.25) }}>
        Sit
      </span>
      <span className="sr-only"> in seat </span>
      <span
        className={`tabular mt-0.5 leading-none text-ivory-500 group-hover:text-ivory-200 ${size >= 44 ? "" : "sr-only"}`}
        style={{ fontSize: Math.max(9, size * 0.15) }}
      >
        {number}
      </span>
    </button>
  );
}
