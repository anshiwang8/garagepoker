"use client";

import type { TableView } from "@garagepoker/protocol";
import { Coffee, LogOut, Menu, MessageSquare, Pause, Play, Square, Volume2, VolumeX } from "lucide-react";
import { formatChips } from "@/lib/chips";
import { VARIANT_SHORT } from "./tableText";
import Link from "next/link";
import { type ReactNode, useEffect, useState, useSyncExternalStore } from "react";
import type { Send } from "@/lib/useTableSocket";

const SOUND_KEY = "gp.sound";

const soundListeners = new Set<() => void>();
/** Used when storage is blocked (private mode): the choice lasts until reload. */
let soundFallback = true;
export function readSound(): boolean {
  try {
    const v = localStorage.getItem(SOUND_KEY);
    return v === null ? soundFallback : v !== "off";
  } catch {
    return soundFallback;
  }
}

/** Sound on/off, remembered in this browser. It controls the your-turn chime (lib/sound.ts). */
function useSoundPref(): [boolean, () => void] {
  const on = useSyncExternalStore(
    (l) => {
      soundListeners.add(l);
      return () => soundListeners.delete(l);
    },
    readSound,
    () => true,
  );
  const toggle = () => {
    soundFallback = !on;
    try {
      localStorage.setItem(SOUND_KEY, on ? "off" : "on");
    } catch {
      // Not remembered, but still toggles.
    }
    soundListeners.forEach((l) => l());
  };
  return [on, toggle];
}

/** Two taps: the first arms it (for 3 s), the second confirms. */
function useTwoTap(onConfirm: () => void): [boolean, () => void, () => void] {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(t);
  }, [armed]);
  const tap = () => {
    if (armed) onConfirm();
    setArmed(!armed);
  };
  return [armed, tap, () => setArmed(false)];
}

/**
 * A table-bar button: icon over a small label on phones, icon beside the
 * label on wide screens. 44 px or more in both directions.
 */
function BarButton({
  icon,
  label,
  onClick,
  tone = "default",
  badge = false,
  pressed,
  onBlur,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  tone?: "default" | "gold" | "danger";
  badge?: boolean;
  pressed?: boolean;
  onBlur?: () => void;
}) {
  const color =
    tone === "gold" ? "text-brass-soft bg-brass/10 shadow-[inset_0_0_0_1px_rgb(201_171_108/.4)]" : tone === "danger" ? "text-oxblood-300 bg-oxblood-600/25 shadow-[inset_0_0_0_1px_rgb(224_113_107/.5)]" : "text-ivory-200 hover:text-ivory-50";
  return (
    <button
      type="button"
      onClick={onClick}
      onBlur={onBlur}
      aria-pressed={pressed}
      className={`relative flex h-12 min-w-12 flex-col items-center justify-center gap-[3px] rounded-[10px] px-1.5 transition-colors duration-150 hover:bg-white/[.05] lg:h-10 lg:flex-row lg:gap-2 lg:px-3 ${color}`}
    >
      {icon}
      <span className="whitespace-nowrap text-[10px] font-medium leading-none tracking-[0.02em] lg:text-[13px]">{label}</span>
      {badge && (
        <>
          <span className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-oxblood-400 ring-2 ring-ink lg:right-1.5 lg:top-1" aria-hidden />
          <span className="sr-only">(something new)</span>
        </>
      )}
    </button>
  );
}

function SquareIcon({
  label,
  onClick,
  tone = "default",
  onBlur,
  pressed,
  children,
}: {
  label: string;
  onClick: () => void;
  tone?: "default" | "gold" | "danger";
  onBlur?: () => void;
  /** For toggles: on or off. */
  pressed?: boolean;
  children: ReactNode;
}) {
  const color =
    tone === "gold"
      ? "text-brass-soft bg-brass/10 shadow-[inset_0_0_0_1px_rgb(201_171_108/.45)]"
      : tone === "danger"
        ? "text-oxblood-300 bg-oxblood-600/25 shadow-[inset_0_0_0_1px_rgb(224_113_107/.55)]"
        : "text-ivory-200 shadow-[inset_0_0_0_1px_rgb(255_255_255/.09)] hover:text-ivory-50";
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      title={pressed === undefined ? label : `${label} ${pressed ? "on" : "off"}`}
      onClick={onClick}
      onBlur={onBlur}
      className={`flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-[10px] px-2.5 text-[12px] font-semibold transition-colors duration-150 hover:bg-white/[.05] lg:h-10 ${color}`}
    >
      {children}
    </button>
  );
}

export function TopBar({
  view,
  send,
  onOptions,
  unread = false,
  onChat,
}: {
  view: TableView;
  send: Send;
  onOptions: () => void;
  /** Chat messages you haven't seen (shown as a dot on Options). */
  unread?: boolean;
  /** Opens chat; while there are unread messages a Chat button shows beside Options. */
  onChat?: () => void;
}) {
  const me = view.you.seat !== null ? view.seats[view.you.seat - 1] : null;
  const live = view.status !== "ended";
  const [sound, toggleSound] = useSoundPref();
  const [leaveArmed, leaveTap, leaveDisarm] = useTwoTap(() => send({ type: "leaveSeat" }));
  const [endArmed, endTap, endDisarm] = useTwoTap(() => send({ type: "endGame" }));
  const owner = view.you.isOwner && live;
  const dc = view.settings.displayCents;

  return (
    <header className="relative z-20 flex shrink-0 items-center gap-1 px-1.5 pt-[env(safe-area-inset-top)] lg:gap-2 lg:px-3" style={{ minHeight: 60 }}>
      <nav className="flex items-center lg:gap-0.5" aria-label="Table">
        <BarButton icon={<Menu size={20} strokeWidth={1.75} />} label="Options" onClick={onOptions} badge={(view.requests?.length ?? 0) > 0} />
        {unread && onChat && (
          <BarButton icon={<MessageSquare size={20} strokeWidth={1.75} />} label="Chat" onClick={onChat} badge />
        )}
        {me && live && (
          <BarButton
            icon={<LogOut size={20} strokeWidth={1.75} />}
            label={leaveArmed ? "Tap again" : "Leave seat"}
            tone={leaveArmed ? "danger" : "default"}
            onClick={leaveTap}
            onBlur={leaveDisarm}
          />
        )}
        {me && live && (
          <BarButton
            icon={<Coffee size={20} strokeWidth={1.75} />}
            label={me.away ? "I'm back" : "Away"}
            tone={me.away ? "gold" : "default"}
            pressed={me.away}
            onClick={() => send({ type: "setAway", away: !me.away })}
          />
        )}
      </nav>
      {/* The room's name plate: wordmark, and on wide screens the game and stakes. */}
      <div className="hidden min-w-0 flex-1 items-center justify-center gap-3 overflow-hidden min-[420px]:flex">
        <Link href="/" className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-md px-1 text-ivory-100" title="GaragePoker home">
          <Monogram />
          <span className="font-display sr-only text-[17px] font-medium tracking-[-0.01em] xl:not-sr-only">GaragePoker</span>
        </Link>
        <span className="hidden h-4 w-px bg-white/10 lg:block" aria-hidden />
        <span className="tabular hidden truncate text-[13px] text-ivory-500 lg:block">
          {VARIANT_SHORT[view.settings.variant]} · {formatChips(view.settings.smallBlind, dc)}/{formatChips(view.settings.bigBlind, dc)}
          {view.handNumber > 0 && <> · Hand {view.handNumber}</>}
        </span>
      </div>
      <div className="ml-auto flex items-center gap-1.5 lg:gap-2">
        <SquareIcon label="Sound" pressed={sound} onClick={toggleSound}>
          {sound ? <Volume2 size={18} strokeWidth={1.75} /> : <VolumeX size={18} strokeWidth={1.75} />}
        </SquareIcon>
        {owner && <span className="mx-0.5 hidden h-5 w-px bg-white/10 sm:block" aria-hidden />}
        {owner && (
          <span className="hidden text-[10px] font-semibold uppercase tracking-[0.16em] text-brass lg:inline" aria-hidden>
            Host
          </span>
        )}
        {owner &&
          (view.status === "paused" ? (
            <SquareIcon label={view.handNumber === 0 ? "Start game" : "Resume"} tone="gold" onClick={() => send({ type: "startGame" })}>
              <Play size={17} strokeWidth={1.75} />
            </SquareIcon>
          ) : view.pauseRequested ? (
            <SquareIcon label="Pausing after this hand (tap to keep playing)" tone="gold" onClick={() => send({ type: "startGame" })}>
              <Pause size={17} strokeWidth={1.75} />
            </SquareIcon>
          ) : (
            <SquareIcon label="Pause after this hand" onClick={() => send({ type: "pauseGame" })}>
              <Pause size={17} strokeWidth={1.75} />
            </SquareIcon>
          ))}
        {owner && (
          <SquareIcon
            label={view.endRequested ? "Ending after this hand" : endArmed ? "Tap again to end the game" : "End game"}
            tone={endArmed || view.endRequested ? "danger" : "default"}
            onClick={view.endRequested ? () => {} : endTap}
            onBlur={endDisarm}
          >
            <Square size={15} strokeWidth={1.75} />
            {endArmed && <span>End?</span>}
          </SquareIcon>
        )}
      </div>
    </header>
  );
}

/** The GP mark: a ruled lozenge, like the card back's. */
export function Monogram({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0">
      <rect x="5" y="5" width="22" height="22" rx="3" transform="rotate(45 16 16)" fill="#7f2930" stroke="rgb(232 210 160 / .55)" strokeWidth="1" />
      <text x="16" y="20" textAnchor="middle" fontFamily="var(--font-serif), Georgia, serif" fontWeight="600" fontSize="10.5" fill="#f3e6c8" letterSpacing=".3">
        GP
      </text>
    </svg>
  );
}
