import { CardBack, PlayingCard } from "@/components/table/PlayingCard";

/** Development only: every card at the sizes the table uses, for checking legibility. */
const SIZES = [24, 28, 36, 44, 62, 84, 100];
const CARDS = ["As", "Kh", "Qd", "Jc", "Ts", "9h", "7d", "2c"];

export default function CardsPage() {
  return (
    <main className="table-room flex min-h-screen flex-col gap-6 p-6">
      {SIZES.map((w) => (
        <div key={w} className="flex flex-wrap items-end gap-2">
          <span className="w-10 text-xs text-muted">{w}px</span>
          {CARDS.map((c) => (
            <PlayingCard key={c} card={c} w={w} h={Math.round(w * 1.4)} />
          ))}
          <CardBack w={w} h={Math.round(w * 1.4)} />
        </div>
      ))}
    </main>
  );
}
