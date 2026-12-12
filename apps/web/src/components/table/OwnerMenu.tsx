"use client";

import type { SeatView, TableView } from "@garagepoker/protocol";
import { useState } from "react";
import { formatChips } from "@/lib/chips";
import { SettingsForm } from "../SettingsForm";
import { Button, ChipInput, ConfirmButton, inputClass, Modal } from "../ui";
import type { Send } from "@/lib/useTableSocket";

export type OwnerTab = "settings" | "players";

export function OwnerMenu({ view, send, onClose, tab: initialTab }: { view: TableView; send: Send; onClose: () => void; tab: OwnerTab }) {
  const [tab, setTab] = useState<OwnerTab>(initialTab);
  return (
    <Modal title="Host tools" onClose={onClose} wide>
      <div className="mb-5 grid grid-cols-2 gap-1 rounded-[12px] bg-graphite-950/70 p-1 shadow-[inset_0_0_0_1px_rgb(255_255_255/.06)]" role="tablist" aria-label="Host tools">
        {(["settings", "players"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`min-h-10 rounded-[9px] text-sm transition-colors ${tab === t ? "bg-ivory-100 font-semibold text-on-light" : "text-ivory-400 hover:text-ivory-100"}`}
          >
            {t === "settings" ? "Table settings" : `Players${(view.requests?.length ?? 0) > 0 ? ` (${view.requests!.length} waiting)` : ""}`}
          </button>
        ))}
      </div>
      {tab === "settings" && <SettingsTab view={view} send={send} />}
      {tab === "players" && <PlayersTab view={view} send={send} />}
    </Modal>
  );
}

function SettingsTab({ view, send }: { view: TableView; send: Send }) {
  const highest = view.seats.reduce((max, s, i) => (s ? i + 1 : max), 0);
  return (
    <div className="flex flex-col gap-3">
      {view.pendingSettings && (
        <p className="rounded-[12px] bg-brass/10 px-3.5 py-2.5 text-sm text-brass-soft shadow-[inset_0_0_0_1px_rgb(201_171_108/.35)]">New settings are saved and apply from the next hand.</p>
      )}
      <SettingsForm
        key={view.pendingSettings ? "pending" : "current"}
        initial={view.pendingSettings ?? view.settings}
        highestOccupiedSeat={highest}
        submitLabel={view.hand ? "Save for next hand" : "Save settings"}
        sectionsOpen
        onSubmit={(settings) => send({ type: "updateSettings", settings })}
      />
    </div>
  );
}

function PlayersTab({ view, send }: { view: TableView; send: Send }) {
  const seated = view.seats.filter((s): s is SeatView => s !== null);
  return (
    <div className="flex flex-col gap-3">
      {seated.length === 0 ? (
        <p className="text-sm text-ivory-500">Nobody is seated yet.</p>
      ) : (
        <>
          <p className="text-xs text-ivory-500">Every change is written to the ledger. Changes to players in a hand apply when it ends.</p>
          {seated.map((s) => (
            <PlayerRow key={s.playerId} seat={s} view={view} send={send} />
          ))}
        </>
      )}
      {(view.blocked?.length ?? 0) > 0 && (
        <div className="rounded-[12px] bg-graphite-900/60 shadow-[inset_0_0_0_1px_rgb(255_255_255/.06)] p-3">
          <h3 className="mb-1 text-sm font-semibold">Blocked</h3>
          <p className="mb-2 text-xs text-ivory-500">They can&apos;t ask for a seat, chat or watch. (Someone determined can still come back from another browser.)</p>
          <ul className="flex flex-col gap-1.5">
            {view.blocked!.map((b) => (
              <li key={b.playerId} className="flex items-center justify-between gap-2">
                <span className="truncate">{b.nickname}</span>
                <Button className="min-h-11" onClick={() => send({ type: "unblock", playerId: b.playerId })}>
                  Unblock
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <JoinCodeSetting view={view} send={send} />
    </div>
  );
}

/** Optional join code: newcomers must enter it to watch or ask for a seat. */
function JoinCodeSetting({ view, send }: { view: TableView; send: Send }) {
  const [code, setCode] = useState(view.joinCode ?? "");
  const valid = /^[A-Za-z0-9]{4,12}$/.test(code.trim());
  return (
    <div className="rounded-[12px] bg-graphite-900/60 shadow-[inset_0_0_0_1px_rgb(255_255_255/.06)] p-3">
      <h3 className="text-sm font-semibold">Join code</h3>
      <p className="mb-2 text-xs text-ivory-500">
        {view.joinCode
          ? `On: newcomers need “${view.joinCode}” to watch or ask for a seat. Players already seated don't.`
          : "Off: anyone with the link can watch and ask for a seat. Add a code for extra privacy if the link gets passed around."}
      </p>
      <div className="flex gap-2">
        <input
          className={`${inputClass} min-h-11`}
          value={code}
          maxLength={12}
          autoCapitalize="none"
          autoComplete="off"
          placeholder="4–12 letters or digits"
          aria-label="Join code"
          onChange={(e) => setCode(e.target.value)}
        />
        <Button className="min-h-11" disabled={!valid || code.trim() === view.joinCode} onClick={() => send({ type: "setJoinCode", code: code.trim() })}>
          Set
        </Button>
        {view.joinCode && (
          <Button
            className="min-h-11"
            onClick={() => {
              setCode("");
              send({ type: "setJoinCode", code: null });
            }}
          >
            Remove
          </Button>
        )}
      </div>
    </div>
  );
}

function PlayerRow({ seat, view, send }: { seat: SeatView; view: TableView; send: Send }) {
  const dc = view.settings.displayCents;
  // Empty until the host types: a prefilled amount is one tap from a mistake.
  const [text, setText] = useState("");
  const [amount, setAmount] = useState<number | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const isMe = seat.playerId === view.you.playerId;
  const adjust = (op: "add" | "remove" | "set") => {
    if (amount === null) return;
    send({ type: "adjustStack", playerId: seat.playerId, op, amount });
    const a = formatChips(amount, dc);
    setSent(op === "add" ? `Adding ${a}` : op === "remove" ? `Removing ${a}` : `Setting stack to ${a}`);
    setText("");
    setAmount(null);
  };

  return (
    <div className="rounded-[12px] bg-graphite-900/60 shadow-[inset_0_0_0_1px_rgb(255_255_255/.06)] p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[15px] font-medium text-ivory-50">
            {seat.isOwner && <span className="text-brass">★ </span>}
            {seat.nickname}
          </span>
          <span className="text-xs text-ivory-500">
            {[`Seat ${seat.seat}`, isMe && "you", seat.away && "away", !seat.connected && "offline", seat.leaving && "leaving after this hand"].filter(Boolean).join(", ")}
          </span>
        </span>
        <span className="font-display tabular shrink-0 text-[20px] text-ivory-50">{formatChips(seat.stack, dc)}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <ChipInput
          centMode={dc}
          className="w-24"
          text={text}
          ariaLabel={`Amount for ${seat.nickname}`}
          placeholder="Amount"
          onText={(t, c) => {
            setText(t);
            setAmount(t.trim() === "" ? null : c);
            setSent(null);
          }}
        />
        <Button disabled={!amount} onClick={() => adjust("add")}>
          Add
        </Button>
        <Button disabled={!amount} onClick={() => adjust("remove")}>
          Remove
        </Button>
        <Button disabled={amount === null} onClick={() => adjust("set")}>
          Set
        </Button>
      </div>
      <p className="mt-1.5 min-h-[1.25rem] text-[12.5px] text-sage-300" role="status">
        {sent && `${sent}. If they're in a hand, it applies when the hand ends.`}
      </p>
      {!isMe && (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-white/[.06] pt-3">
          <ConfirmButton
            label={seat.leaving ? "Leaving after hand" : "Kick"}
            confirm={`Kick ${seat.nickname}?`}
            onConfirm={() => send({ type: "kick", playerId: seat.playerId })}
          />
          <ConfirmButton
            label="Kick and block"
            confirm={`Block ${seat.nickname}?`}
            onConfirm={() => send({ type: "kick", playerId: seat.playerId, block: true })}
          />
          <ConfirmButton
            label="Make owner"
            confirm="Tap again to hand over"
            variant="secondary"
            onConfirm={() => send({ type: "transferOwnership", playerId: seat.playerId })}
          />
        </div>
      )}
    </div>
  );
}
