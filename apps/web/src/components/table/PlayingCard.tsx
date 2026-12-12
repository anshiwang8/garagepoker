import type { CSSProperties } from "react";
import type React from "react";

export const SUITS: Record<string, { symbol: string; color: string }> = {
  s: { symbol: "♠", color: "var(--color-spade)" },
  h: { symbol: "♥", color: "var(--color-heart)" },
  d: { symbol: "♦", color: "var(--color-diamond)" },
  c: { symbol: "♣", color: "var(--color-club)" },
};

/** "Kh" → "K", "Tc" → "10". */
export const rankText = (card: string) => (card[0] === "T" ? "10" : card[0]!);
const RANK_ORDER = "23456789TJQKA";
/** High to low: a stable order for cards shown after a hand. */
export const byRank = (a: string, b: string) => RANK_ORDER.indexOf(b[0]!) - RANK_ORDER.indexOf(a[0]!) || a[1]!.localeCompare(b[1]!);

/** "Kh" → "K♥". */
export const prettyCard = (card: string) => `${rankText(card)}${SUITS[card[1]!]!.symbol}`;

/**
 * Suit glyphs, drawn for GaragePoker on a 100×100 grid: full, rounded
 * shapes that stay recognisable at a dozen pixels (no font glyphs, which
 * vary by platform and turn into emoji on some phones).
 */
const SUIT_PATHS: Record<string, React.ReactNode> = {
  h: <path d="M50 90C24 70 5 53 5 32 5 17 16 7 29.5 7 39 7 46 12.5 50 21 54 12.5 61 7 70.5 7 84 7 95 17 95 32 95 53 76 70 50 90Z" />,
  d: <path d="M50 3C60 20 73 35 89 50 73 65 60 80 50 97 40 80 27 65 11 50 27 35 40 20 50 3Z" />,
  s: (
    <path d="M50 4C60 21 94 37 94 60 94 74 83.5 83 71 83 63 83 56.5 79.5 53 73.5 53.5 83 57.5 90.5 66 96H34C42.5 90.5 46.5 83 47 73.5 43.5 79.5 37 83 29 83 16.5 83 6 74 6 60 6 37 40 21 50 4Z" />
  ),
  c: (
    <>
      <circle cx="50" cy="27" r="19.5" />
      <circle cx="26.5" cy="58" r="19.5" />
      <circle cx="73.5" cy="58" r="19.5" />
      <path d="M43 40H57L55 60C55.5 76 59 88 67 96H33C41 88 44.5 76 45 60Z" />
    </>
  ),
};

export function SuitIcon({ suit, size, color, className }: { suit: string; size: number; color?: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} fill={color ?? "currentColor"} aria-hidden className={className} style={{ display: "block" }}>
      {SUIT_PATHS[suit]}
    </svg>
  );
}

const SUIT_NAMES: Record<string, string> = { s: "spades", h: "hearts", d: "diamonds", c: "clubs" };
const RANK_NAMES: Record<string, string> = { A: "Ace", K: "King", Q: "Queen", J: "Jack", T: "10" };
/** "Kh" → "King of hearts", for screen readers. */
export const cardName = (card: string) => `${RANK_NAMES[card[0]!] ?? card[0]} of ${SUIT_NAMES[card[1]!]}`;

/**
 * GaragePoker's own card back: oxblood stock (or navy, or graphite), a fine
 * engraved lattice, a ruled border and, on larger cards, a GP lozenge.
 */
export function CardBack({ w, h, style }: { w: number; h: number; style?: CSSProperties }) {
  const r = Math.max(3, w * 0.09);
  const inset = Math.max(2, w * 0.075);
  const lattice = Math.max(4, w * 0.12);
  return (
    <div role="img" aria-label="Face-down card" className="card-back relative shrink-0 overflow-hidden" style={{ width: w, height: h, borderRadius: r, ...style }}>
      <div
        className="absolute"
        style={{
          inset,
          borderRadius: Math.max(1.5, r - inset * 0.6),
          border: "1px solid var(--back-line)",
          backgroundImage: `repeating-linear-gradient(45deg, var(--back-line) 0 0.6px, transparent 0.6px ${lattice}px), repeating-linear-gradient(-45deg, var(--back-line) 0 0.6px, transparent 0.6px ${lattice}px)`,
          opacity: 0.7,
        }}
      />
      {w >= 34 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className="font-display flex items-center justify-center font-semibold"
            style={{
              width: w * 0.46,
              height: w * 0.46,
              transform: "rotate(45deg)",
              background: "var(--back-2)",
              border: "1px solid var(--back-line)",
              color: "rgb(232 214 170 / 0.8)",
              fontSize: w * 0.17,
              letterSpacing: "0.02em",
            }}
          >
            <span style={{ transform: "rotate(-45deg)" }}>GP</span>
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * A face-up card: a large serif rank and its suit in the top-left corner
 * (readable when cards overlap in a fan), and a large suit in the lower
 * right. Courts and aces carry a fine ruled frame so they read at a glance.
 * `card` null is a card back.
 */
export function PlayingCard({
  card,
  w,
  h,
  dim = false,
  style,
}: {
  card: string | null;
  w: number;
  h: number;
  dim?: boolean;
  style?: CSSProperties;
}) {
  if (!card) return <CardBack w={w} h={h} style={style} />;
  const suit = SUITS[card[1]!]!;
  const rank = rankText(card);
  const r = Math.max(3, w * 0.09);
  const court = "JQKA".includes(card[0]!);
  const small = w < 40;
  return (
    <div
      role="img"
      aria-label={cardName(card)}
      className={`card-face relative shrink-0 overflow-hidden leading-none ${dim ? "brightness-[.55] saturate-[.7]" : ""}`}
      style={{ width: w, height: h, borderRadius: r, color: suit.color, ...style }}
    >
      {court && !small && (
        <div
          aria-hidden
          className="absolute"
          style={{ left: w * 0.3, top: h * 0.27, right: w * 0.07, bottom: w * 0.07, borderRadius: r * 0.6, border: `1px solid currentColor`, opacity: 0.18 }}
        />
      )}
      <span
        aria-hidden
        className="absolute flex flex-col items-center"
        // Corner size follows the "large card corners" preference (--card-index-scale).
        style={{ left: w * 0.075, top: w * 0.07, gap: w * 0.035 }}
      >
        <span
          className="font-display font-semibold"
          style={{
            fontSize: `calc(${w * (rank.length > 1 ? (small ? 0.44 : 0.4) : small ? 0.52 : 0.46)}px * var(--card-index-scale, 1))`,
            lineHeight: 0.82,
            letterSpacing: rank.length > 1 ? "-0.07em" : "-0.01em",
            fontVariationSettings: '"opsz" 72, "SOFT" 0',
          }}
        >
          {rank}
        </span>
        <span style={{ width: `calc(${w * 0.27}px * var(--card-index-scale, 1))`, height: `calc(${w * 0.27}px * var(--card-index-scale, 1))` }}>
          <SuitIcon suit={card[1]!} size={w * 0.27} className="h-full w-full" />
        </span>
      </span>
      <span aria-hidden className="absolute" style={{ right: w * 0.08, bottom: w * 0.08 }}>
        <SuitIcon suit={card[1]!} size={w * (small ? 0.5 : 0.52)} />
      </span>
    </div>
  );
}

/**
 * How a seat's cards are dealt: from (x, y), relative to the fan's top left,
 * one card per player per round, starting with the seat `slot` places left of
 * the button's left.
 */
export type Deal = { x: number; y: number; slot: number; players: number; gap: number };

/**
 * Cards held at a seat: overlapping and fanned about their bottom centre.
 * `step` is how far each card sits right of the previous one. With `deal`,
 * the cards fly in from the dealer when they mount.
 */
export function CardFan({
  cards,
  w,
  h,
  step,
  spread,
  dim = false,
  deal,
}: {
  cards: (string | null)[];
  w: number;
  h: number;
  step: number;
  /** Degrees between neighbouring cards. */
  spread: number;
  dim?: boolean;
  deal?: Deal | null;
}) {
  const n = cards.length;
  const width = w + step * Math.max(0, n - 1);
  return (
    <div className="relative" style={{ width, height: h }}>
      {cards.map((c, i) => (
        <div
          key={i}
          className={deal ? "deal-in" : undefined}
          style={{
            position: "absolute",
            left: i * step,
            top: 0,
            width: w,
            height: h,
            ...(deal && {
              "--deal-dx": `${deal.x - (i * step + w / 2)}px`,
              "--deal-dy": `${deal.y - h / 2}px`,
              animationDelay: `${(i * deal.players + deal.slot) * deal.gap}ms`,
            }),
          }}
        >
          <PlayingCard
            card={c}
            w={w}
            h={h}
            dim={dim}
            style={{ transform: `rotate(${(i - (n - 1) / 2) * spread}deg)`, transformOrigin: "50% 100%" }}
          />
        </div>
      ))}
    </div>
  );
}
