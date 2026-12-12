"use client";

import { raisePresets, VARIANTS } from "@garagepoker/engine";
import type { ClientMessage, TableView } from "@garagepoker/protocol";
import { Minus, Plus } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { chipsToInput, formatChips, parseChips } from "@/lib/chips";
import { usePrefs } from "@/lib/prefs";
import { useSent } from "@/lib/useSent";
import { turnHint } from "./Learn";
import { DiscardPicker } from "./DiscardPicker";
import { byRank, rankText } from "./PlayingCard";
import { RunItTwicePrompt } from "./RunItTwicePrompt";
import { showingResult, waitingText } from "./tableText";
import type { Send } from "@/lib/useTableSocket";

/**
 * The bottom action zone (SPEC §7): exactly one of a prompt, the action row,
 * the raise panel, the show-cards bar or a status pill.
 */
export function ActionZone({
  view,
  send,
  now,
  initialRaising = false,
}: {
  view: TableView;
  send: Send;
  now: number;
  /** Dev states only: open with the raise panel showing. */
  initialRaising?: boolean;
}) {
  const [raising, setRaising] = useState<{ hand: number; open: boolean; byKey?: boolean }>({ hand: view.handNumber, open: initialRaising });
  const hand = view.hand;
  // A tap is for this moment in the hand; until the server moves on, the buttons are "sent".
  const seq = hand?.log.length ?? 0;
  const [sent, markSent] = useSent(`${view.handNumber}:${seq}`);
  const learn = usePrefs().learn;
  const legal = view.you.legal;
  const me = view.you.seat !== null ? view.seats[view.you.seat - 1] : null;
  // The misclick guard lives here, not in the row, so coming Back from the raise panel doesn't re-arm it.
  const armed = useArmed(hand && legal ? `${view.handNumber}:${seq}:${legal.callAmount}` : "idle");

  if (view.you.request) {
    return (
      <Pill>
        Waiting for the owner to approve your {view.you.request.kind === "seat" ? "seat" : "rebuy"}…
        <button type="button" className="ml-2 font-semibold text-accent relative before:absolute before:-inset-x-2 before:-inset-y-3 before:content-['']" onClick={() => send({ type: "cancelRequest" })}>
          Cancel
        </button>
      </Pill>
    );
  }
  if (hand?.discard && me) return <DiscardPicker view={view} send={send} now={now} />;
  if (hand?.ritOffer) return <RunItTwicePrompt view={view} send={send} now={now} />;

  if (hand && legal && me) {
    const open = raising.open && raising.hand === view.handNumber && legal.canRaise;
    const act: Act = (action) => {
      if (sent) return;
      markSent();
      setRaising({ hand: view.handNumber, open: false });
      send({ type: "act", hand: view.handNumber, seq, action });
    };
    if (open) {
      return (
        <RaisePanel
          view={view}
          focusAmount={!!raising.byKey}
          onBack={() => setRaising({ hand: view.handNumber, open: false })}
          onRaise={(to) => act({ type: "raise", to })}
        />
      );
    }
    const row = (full: boolean) => (
      <ActionRow
        view={view}
        sent={sent}
        armed={armed}
        full={full}
        onRaise={(byKey) => setRaising({ hand: view.handNumber, open: true, byKey })}
        act={act}
      />
    );
    if (!learn) return row(false);
    return (
      <div className="ml-auto flex w-full max-w-[34rem] flex-col gap-1.5">
        <p className="text-xs text-white/75" role="note">
          {turnHint(view)}
        </p>
        {row(true)}
      </div>
    );
  }

  if (showingResult(view) && me && canShowCards(view)) return <ShowCardsBar view={view} send={send} />;
  if (view.status === "paused" && view.you.isOwner && !hand) {
    return (
      <div className="ml-auto flex w-full max-w-[34rem]">
        <ActButton tone="gold" onClick={() => send({ type: "startGame" })}>
          {view.handNumber === 0 ? "Start game" : "Resume game"}
        </ActButton>
      </div>
    );
  }
  const text = hand
    ? waitingText(view)
    : showingResult(view)
      ? "Hand over"
      : view.status === "paused" && !view.you.isOwner
        ? view.handNumber === 0
          ? "Waiting for the owner to start"
          : "Paused by owner"
        : view.you.seat === null && view.status !== "ended" && !view.you.watchBlocked
          ? "Tap Sit to join the game"
          : null;
  return text ? <Pill>{text}</Pill> : null;
}

type Act = (action: Extract<ClientMessage, { type: "act" }>["action"]) => void;

/** Keys aren't shortcuts while typing, with a modifier held, or under a dialog. */
function shortcutBlocked(e: KeyboardEvent): boolean {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return true;
  const t = e.target as HTMLElement | null;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return true;
  return !!document.querySelector('[role="dialog"]');
}

/** Single-key shortcuts for the action row: k check, c call, r raise, f fold. */
function useShortcuts(keys: Record<string, (() => void) | null>) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (shortcutBlocked(e)) return;
      const run = keys[e.key.toLowerCase()];
      if (!run) return;
      e.preventDefault();
      run();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
}

/**
 * Taps in the first moment after the buttons appear (or the price changes)
 * are ignored: a tap meant for something else can't land on a new button.
 */
const ARM_MS = 350;
function useArmed(key: string): boolean {
  const [armedFor, setArmedFor] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setArmedFor(key), ARM_MS);
    return () => clearTimeout(t);
  }, [key]);
  return armedFor === key;
}

function ActionRow({
  view,
  sent,
  armed,
  onRaise,
  act,
  full = false,
}: {
  view: TableView;
  sent: boolean;
  /** False for a moment after the buttons appear or the price changes: taps are ignored. */
  armed: boolean;
  onRaise: (byKey: boolean) => void;
  act: Act;
  full?: boolean;
}) {
  const hand = view.hand!;
  const legal = view.you.legal!;
  const me = view.seats[view.you.seat! - 1]!;
  const dc = view.settings.displayCents;
  const callAllIn = legal.callAmount > 0 && legal.callAmount >= me.stack;
  // Folding when you could check for free takes a second tap (or F twice).
  const [foldArmed, setFoldArmed] = useState(false);
  useEffect(() => {
    if (!foldArmed) return;
    const t = setTimeout(() => setFoldArmed(false), 3000);
    return () => clearTimeout(t);
  }, [foldArmed]);
  const fold = () => {
    if (!armed || sent) return;
    if (legal.canCheck && !foldArmed) return setFoldArmed(true);
    act({ type: "fold" });
  };
  const guard = (fn: () => void) => () => armed && fn();
  useShortcuts({
    k: legal.canCheck && !sent ? guard(() => act({ type: "check" })) : null,
    c: legal.canCheck || sent ? null : guard(() => act({ type: "call" })),
    r: legal.canRaise && !sent ? guard(() => onRaise(true)) : null,
    f: sent ? null : fold,
  });
  return (
    <div
      className={`ml-auto flex gap-2 transition-opacity duration-150 ${full ? "w-full" : "w-full max-w-[34rem]"} ${armed ? "" : "opacity-80"}`}
      role="group"
      aria-label="Your turn"
      aria-busy={sent}
    >
      {/* Announces the fold confirmation (the button's own text changes silently). */}
      <span className="sr-only" role="status">
        {foldArmed ? "Checking is free. Press Fold again to fold anyway." : ""}
      </span>
      <ActButton tone="raise" disabled={!legal.canRaise || sent} busy={sent && legal.canRaise} onClick={guard(() => onRaise(false))} hotkey="R">
        {hand.currentBet === 0 ? "Bet" : "Raise"}
      </ActButton>
      {legal.canCheck ? (
        <ActButton tone="primary" disabled={sent} busy={sent} onClick={guard(() => act({ type: "check" }))} hotkey="K">
          Check
        </ActButton>
      ) : (
        <ActButton tone="primary" disabled={sent} busy={sent} onClick={guard(() => act({ type: "call" }))} sub={formatChips(legal.callAmount, dc)} hotkey="C">
          {callAllIn ? "Call all in" : "Call"}
        </ActButton>
      )}
      <ActButton
        tone={foldArmed ? "foldArmed" : "fold"}
        disabled={sent}
        busy={sent}
        onClick={fold}
        onBlur={() => setFoldArmed(false)}
        hotkey="F"
        sub={foldArmed ? "Check is free" : undefined}
      >
        {foldArmed ? "Fold?" : "Fold"}
      </ActButton>
    </div>
  );
}

function Pill({ children }: { children: ReactNode }) {
  return (
    <div className="flex justify-center">
      {/* The live region stays put; only the text inside it is replaced (and fades in). */}
      <div
        className="flex min-h-11 items-center gap-2 rounded-full bg-graphite-850/90 px-4 py-2 text-sm text-ivory-200 shadow-[inset_0_0_0_1px_rgb(255_255_255/.07),var(--shadow-2)]"
        role="status"
      >
        <span key={typeof children === "string" ? children : undefined} className="fade-up flex items-center gap-2">
          {children}
        </span>
      </div>
    </div>
  );
}

/**
 * Button tones: the safe, likely action (Check / Call) is the filled ivory
 * one; Raise is a raised graphite key; Fold is quiet with an oxblood rule.
 */
const TONES = {
  primary: "border-transparent bg-ivory-100 text-on-light shadow-[inset_0_1px_0_#fff,0_1px_0_rgb(0_0_0/.4),var(--shadow-2)] hover:bg-ivory-50 active:bg-ivory-200",
  raise: "border-line-strong bg-graphite-600 text-ivory-50 shadow-[inset_0_1px_0_rgb(255_255_255/.09),var(--shadow-2)] hover:bg-graphite-500 active:bg-graphite-700",
  fold: "border-oxblood-600/80 bg-oxblood-700/25 text-oxblood-300 hover:bg-oxblood-700/40 active:bg-oxblood-700/55",
  foldArmed: "border-oxblood-400 bg-oxblood-600 text-white",
  gold: "border-transparent bg-ivory-100 text-on-light shadow-[inset_0_1px_0_#fff,var(--shadow-2)] hover:bg-ivory-50 active:bg-ivory-200",
  grey: "border-white/12 bg-graphite-850 text-ivory-200 hover:bg-graphite-800 active:bg-graphite-900",
  green: "border-line-strong bg-graphite-600 text-ivory-50 shadow-[inset_0_1px_0_rgb(255_255_255/.07),var(--shadow-2)] hover:bg-graphite-600 active:bg-graphite-800",
  greenFilled: "border-transparent bg-ivory-100 text-on-light shadow-[inset_0_1px_0_#fff,var(--shadow-2)] hover:bg-ivory-50 active:bg-ivory-200",
};

const HOTKEY_LABEL: Record<string, string> = { Escape: "Esc", Enter: "↵" };

/** A big outlined action button; pressed, it fills. Disabled stays visible, dimmed. */
function ActButton({
  tone,
  sub,
  hotkey,
  className = "",
  children,
  busy = false,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone: keyof typeof TONES; sub?: string; hotkey?: string; busy?: boolean }) {
  return (
    <button
      type="button"
      aria-keyshortcuts={hotkey}
      className={`relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center rounded-[10px] border px-1.5 font-semibold leading-tight transition-[background-color,color,transform,opacity] duration-150 active:scale-[0.985] disabled:pointer-events-none ${busy ? "disabled:opacity-55" : "disabled:opacity-30"} ${TONES[tone]} ${className}`}
      {...props}
    >
      {hotkey && (
        <kbd aria-hidden className="hotkey-hint absolute right-2 top-1.5 rounded-[3px] font-sans text-[10px] font-semibold leading-none opacity-45">
          {HOTKEY_LABEL[hotkey] ?? hotkey}
        </kbd>
      )}
      <span className="text-[15px] tracking-[0.01em]">{children}</span>
      {sub && <span className="tabular text-[14px] font-medium opacity-80">{sub}</span>}
    </button>
  );
}

/** "2BB", "7.5BB": the amount in big blinds, to one decimal (integer maths). */
function inBigBlinds(amount: number, bb: number): string {
  const tenths = Math.round((amount * 10) / bb);
  return `${Math.floor(tenths / 10)}${tenths % 10 ? `.${tenths % 10}` : ""}BB`;
}

function RaisePanel({
  view,
  onBack,
  onRaise,
  focusAmount = false,
}: {
  view: TableView;
  onBack: () => void;
  onRaise: (to: number) => void;
  /** Opened with the R key: put the cursor in the amount, ready to type. (Not on touch: no keyboard pops up.) */
  focusAmount?: boolean;
}) {
  const legal = view.you.legal!;
  const hand = view.hand!;
  const { settings } = view;
  const dc = settings.displayCents;
  const me = view.seats[view.you.seat! - 1]!;
  const min = legal.minRaiseTo;
  const max = legal.maxRaiseTo;
  const allInTo = me.bet + me.stack;
  const potLimit = VARIANTS[settings.variant].betting === "PL";
  // SPEC §7: big-blind multiples preflop until someone raises; pot fractions otherwise.
  const unopened = hand.street === "preflop" && !view.seats.some((s) => s?.inHand && s.lastAction?.type === "raise");
  const presets = raisePresets({
    unopened,
    bigBlind: settings.bigBlind,
    pot: hand.pot,
    currentBet: hand.currentBet,
    callAmount: legal.callAmount,
    minRaiseTo: min,
    maxRaiseTo: max,
    allInTo,
    potLimit,
  });
  // The table's natural step: a big blind, or the small blind in cent mode.
  const step = dc && settings.smallBlind > 0 ? settings.smallBlind : settings.bigBlind;

  const [amount, setAmount] = useState(min);
  const [text, setText] = useState(chipsToInput(min, dc));
  const [typedBad, setTypedBad] = useState(false);
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  const choose = (to: number) => {
    const v = clamp(to);
    setAmount(v);
    setText(chipsToInput(v, dc));
    setTypedBad(false);
  };
  const error = typedBad
    ? "Enter an amount"
    : amount < min
      ? `The minimum is ${formatChips(min, dc)}`
      : amount > max
        ? potLimit && max < allInTo
          ? `The pot limit is ${formatChips(max, dc)}`
          : `You can bet at most ${formatChips(max, dc)}`
        : null;
  const verb = amount === allInTo ? "All in" : hand.currentBet === 0 ? "Bet" : "Raise";

  // Enter bets (also from the amount box), Escape goes back.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[role="dialog"]')) return;
      if (e.key === "Escape") onBack();
      else if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        if (!error) onRaise(amount);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="ml-auto flex w-full max-w-[35rem] gap-3" role="group" aria-label="Raise">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-medium uppercase tracking-[0.12em] text-ivory-500">Your bet</span>
          <span className={`relative flex h-14 items-center rounded-[12px] border bg-graphite-900 px-3 shadow-[inset_0_2px_4px_rgb(0_0_0/.35)] focus-within:border-ivory-200/60 ${error ? "border-oxblood-400" : "border-white/10"}`}>
            <input
              inputMode={dc ? "decimal" : "numeric"}
              autoComplete="off"
              aria-label="Bet amount"
              aria-invalid={!!error}
              ref={(el) => {
                if (el && focusAmount && document.activeElement !== el && !el.dataset.focused) {
                  el.dataset.focused = "1";
                  el.focus();
                  el.select();
                }
              }}
              className="tabular w-full min-w-0 bg-transparent pr-14 text-[30px] font-semibold leading-none tracking-[-0.01em] text-ivory-50 outline-none"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                const cents = parseChips(e.target.value, dc);
                setTypedBad(cents === null);
                if (cents !== null) setAmount(cents);
              }}
              onBlur={() => !typedBad && choose(amount)}
            />
            <span className="tabular absolute right-2 top-1/2 -translate-y-1/2 rounded-[4px] bg-graphite-700 px-1.5 py-1 text-[11px] font-semibold leading-none text-ivory-200">
              {inBigBlinds(amount, settings.bigBlind)}
            </span>
          </span>
        </label>
        {error && (
          <p className="-mt-1 text-xs text-danger-text" role="alert">
            {error}
          </p>
        )}
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${presets.length}, minmax(0, 1fr))` }}>
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => choose(p.to)}
              aria-pressed={amount === p.to}
              className={`min-h-11 rounded-[8px] border px-0.5 text-[12px] font-semibold leading-tight transition-colors ${
                amount === p.to ? "border-ivory-100 bg-ivory-100 text-on-light" : "border-white/10 bg-graphite-850 text-ivory-200 hover:bg-graphite-800"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <StepButton label="Less" onClick={() => choose(amount - step)} disabled={amount <= min}>
            <Minus size={18} />
          </StepButton>
          <input
            type="range"
            className="bet-slider min-w-0 flex-1"
            style={{ ["--fill" as string]: `${max > min ? ((clamp(amount) - min) / (max - min)) * 100 : 100}%` }}
            min={min}
            max={max}
            step={1}
            value={clamp(amount)}
            aria-label="Bet amount slider"
            aria-valuetext={formatChips(clamp(amount), dc)}
            onChange={(e) => choose(Number(e.target.value))}
          />
          <StepButton label="More" onClick={() => choose(amount + step)} disabled={amount >= max}>
            <Plus size={18} />
          </StepButton>
        </div>
        <div className="tabular -mt-1 flex justify-between text-[11px] text-ivory-500">
          <span>Min {formatChips(min, dc)}</span>
          <span>
            {potLimit && max < allInTo ? "Pot max" : "Max"} {formatChips(max, dc)}
          </span>
        </div>
      </div>
      <div className="flex w-[6.5rem] shrink-0 flex-col gap-2 pt-[26px]">
        <ActButton tone="grey" onClick={onBack} hotkey="Escape">
          Back
        </ActButton>
        <ActButton tone="greenFilled" disabled={!!error} onClick={() => onRaise(amount)} sub={formatChips(amount, dc)} hotkey="Enter">
          {verb}
        </ActButton>
      </div>
    </div>
  );
}

function StepButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] border border-white/10 bg-graphite-850 text-ivory-100 transition-colors hover:bg-graphite-800 active:bg-graphite-700 disabled:opacity-30"
    >
      {children}
    </button>
  );
}

/** Suit colours that read on the dark action zone. */
const LIGHT_SUIT: Record<string, { symbol: string; color: string }> = {
  s: { symbol: "♠", color: "var(--color-spade-light)" },
  h: { symbol: "♥", color: "var(--color-heart-light)" },
  d: { symbol: "♦", color: "var(--color-diamond-light)" },
  c: { symbol: "♣", color: "var(--color-club-light)" },
};

const myShown = (view: TableView) => view.lastHand!.showed.filter((s) => s.seat === view.you.seat).flatMap((s) => s.cards);
/** You were dealt in and your hand wasn't shown down: you get the show-cards bar. */
const canShowCards = (view: TableView) => (view.you.showable?.length ?? 0) > 0 || myShown(view).length > 0;

/**
 * After a hand, until the next deal: show your cards to everyone. Each tap is
 * final (SPEC §7). Null when you have nothing to show.
 */
function ShowCardsBar({ view, send }: { view: TableView; send: Send }) {
  const last = view.lastHand!;
  const showable = view.you.showable ?? [];
  const shown = myShown(view);
  const cards = [...shown, ...showable].sort(byRank);
  const show = (cs: string[]) => send({ type: "showCards", hand: last.number, cards: cs });
  return (
    <div className="ml-auto flex w-full max-w-[34rem] flex-col gap-1.5" role="group" aria-label="Show your cards">
      <p className="text-[12.5px] text-ivory-500">Show your cards to the table? Showing is final.</p>
      <div className="flex gap-2">
      <ActButton tone="green" className={cards.length > 2 ? "flex-[1.6]" : "flex-[1.4]"} disabled={showable.length === 0} onClick={() => show(showable)}>
        <span className={cards.length > 2 ? "" : "text-[15px]"}>{cards.length > 2 ? "Show all" : "Show all cards"}</span>
      </ActButton>
      {cards.map((c) => {
        const done = !showable.includes(c);
        const suit = LIGHT_SUIT[c[1]!]!;
        return (
          <ActButton key={c} tone="green" disabled={done} onClick={() => show([c])}>
            {done ? (
              <span className="flex flex-col items-center text-[12px] leading-tight">
                <span className="text-[15px] normal-case" style={{ color: suit.color }}>
                  {rankText(c)}
                  {suit.symbol}
                </span>
                Shown
              </span>
            ) : (
              <span className="text-lg normal-case" style={{ color: suit.color }}>
                <span className="sr-only">Show </span>
                {rankText(c)}
                {suit.symbol}
              </span>
            )}
          </ActButton>
        );
      })}
      </div>
    </div>
  );
}
