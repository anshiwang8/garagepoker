"use client";

import type { TableView } from "@garagepoker/protocol";
import { SendHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Send } from "@/lib/useTableSocket";
import { inputClass } from "../ui";

const MAX_CHARS = 200;

/** Why you can't chat right now, or null if you can. */
export function chatBlockedReason(view: TableView): string | null {
  if (view.you.blocked) return "The owner removed you from this table.";
  if (view.you.codeRequired) return "Enter the join code to chat.";
  if (!view.settings.chat) return "The owner turned chat off.";
  if (view.you.watchBlocked) return "Take a seat to chat.";
  return null;
}

/** Messages not yours newer than `readId`. */
export function unreadCount(view: TableView, readId: number): number {
  return (view.chat ?? []).filter((c) => c.id > readId && !c.mine).length;
}

/**
 * Table chat (SPEC §5): the last 40 messages and a box to send one. Plain
 * text, 200 characters, one message a second. Session only: it goes when
 * the table does.
 */
export function ChatPanel({ view, send, autoFocus = false }: { view: TableView; send: Send; autoFocus?: boolean }) {
  const [text, setText] = useState("");
  const list = useRef<HTMLOListElement>(null);
  const messages = view.chat ?? [];
  const lastId = messages.length ? messages[messages.length - 1]!.id : 0;
  const blocked = chatBlockedReason(view);

  // Keep the newest message in view as they arrive.
  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lastId]);

  const submit = () => {
    const clean = text.trim();
    if (!clean || blocked) return;
    send({ type: "chat", text: clean.slice(0, MAX_CHARS) });
    setText("");
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <ol ref={list} className="scroll-quiet flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pr-1 text-sm" aria-live="polite" aria-label="Chat messages">
        {messages.length === 0 && (
          <li className="m-auto max-w-[16rem] py-8 text-center text-[13px] leading-relaxed text-ivory-500">
            Nothing here yet. Messages go to everyone at the table{view.settings.spectators ? " and watching" : ""}.
          </li>
        )}
        {messages.map((m, i) => {
          const prev = messages[i - 1];
          const grouped = prev && prev.name === m.name && prev.seat === m.seat;
          return (
            <li key={m.id} className={`break-words leading-snug ${grouped ? "-mt-1.5" : ""}`}>
              {!grouped && (
                <span className="mb-0.5 flex items-baseline gap-1.5">
                  <span className={`text-[12.5px] font-semibold ${m.mine ? "text-brass-soft" : "text-ivory-100"}`}>{m.name}</span>
                  {m.seat === null && <span className="text-[11px] text-ivory-600">watching</span>}
                </span>
              )}
              <span className="block text-ivory-200">{m.text}</span>
            </li>
          );
        })}
      </ol>
      {blocked ? (
        <p className="text-xs text-ivory-500">{blocked}</p>
      ) : (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <input
            className={`${inputClass} min-h-11`}
            value={text}
            maxLength={MAX_CHARS}
            autoFocus={autoFocus}
            placeholder="Message the table"
            aria-label="Chat message"
            enterKeyHint="send"
            onChange={(e) => setText(e.target.value)}
          />
          <button
            type="submit"
            disabled={!text.trim()}
            aria-label="Send message"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-ivory-100 text-on-light transition-colors hover:bg-ivory-50 disabled:bg-graphite-700 disabled:text-ivory-500"
          >
            <SendHorizontal size={18} aria-hidden />
          </button>
        </form>
      )}
    </div>
  );
}
