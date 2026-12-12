"use client";

import type { TableView } from "@garagepoker/protocol";
import { useMemo, useSyncExternalStore } from "react";

/**
 * Tables you've opened in this browser, newest first, so the home page can
 * take you straight back. Browser-only (localStorage), like everything else
 * GaragePoker remembers: nothing about you is stored on the server. A table
 * is deleted after 12 hours with nobody connected, so old entries may be
 * gone; the table page says so if one is.
 */
export interface RecentTable {
  id: string;
  /** "NLH 10/20", as shown on the table. */
  game: string;
  /** Your seat's nickname, if you had one. */
  nickname: string | null;
  owner: boolean;
  /** Last opened (ms since epoch, from this browser's clock). */
  at: number;
}

const KEY = "gp.recent";
const CHANGED = "gp-recent-changed";
const MAX = 6;
/** Tables are deleted after 12 h idle; after a day an entry is certainly stale. */
const MAX_AGE_MS = 24 * 60 * 60 * 1000;
const ID = /^[A-Za-z0-9]{10}$/;

function read(): RecentTable[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]") as unknown;
    if (!Array.isArray(raw)) return [];
    return raw.filter(
      (x): x is RecentTable =>
        !!x &&
        typeof x === "object" &&
        typeof (x as RecentTable).id === "string" &&
        ID.test((x as RecentTable).id) &&
        typeof (x as RecentTable).game === "string" &&
        typeof (x as RecentTable).at === "number",
    );
  } catch {
    return [];
  }
}

function write(list: RecentTable[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    // Private mode: not remembered.
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** Records (or refreshes) a table you've just opened. */
export function rememberTable(entry: RecentTable): void {
  const list = read().filter((t) => t.id !== entry.id);
  write([entry, ...list]);
}

export function forgetTable(id: string): void {
  write(read().filter((t) => t.id !== id));
}

const subscribe = (onChange: () => void) => {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
};
const readRaw = () => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};

/** Recent tables from the last day, newest first; empty while rendering on the server. */
export function useRecentTables(now: number | null): RecentTable[] {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "");
  return useMemo(() => (raw && now !== null ? read().filter((t) => now - t.at < MAX_AGE_MS) : []), [raw, now]);
}

/** What to remember about a table, from its view. */
export function recentFrom(view: TableView, game: string, at: number): RecentTable {
  const me = view.you.seat !== null ? view.seats[view.you.seat - 1] : null;
  return { id: view.tableId, game, nickname: me?.nickname ?? null, owner: view.you.isOwner, at };
}
