"use client";

import { type ButtonHTMLAttributes, createContext, type ReactNode, useContext, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { chipsToInput, parseChips } from "@/lib/chips";

type Variant = "primary" | "secondary" | "danger" | "ghost";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-ivory-100 text-on-light font-semibold shadow-[inset_0_1px_0_#fff,0_1px_2px_rgb(0_0_0/.4)] hover:bg-ivory-50 active:bg-ivory-200",
  secondary: "bg-graphite-800 text-ivory-100 font-medium shadow-[inset_0_0_0_1px_rgb(255_255_255/.08),inset_0_1px_0_rgb(255_255_255/.04)] hover:bg-graphite-700",
  danger: "bg-oxblood-600 text-white font-semibold shadow-[inset_0_1px_0_rgb(255_255_255/.12)] hover:bg-oxblood-600/90",
  ghost: "text-ivory-400 hover:text-ivory-100 hover:bg-white/[.05]",
};

export function Button({
  variant = "secondary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] px-3.5 py-2 text-sm transition-[background-color,color,transform] duration-150 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}

/** Open modals, innermost last: only the top one answers Escape. */
const modalStack: symbol[] = [];

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Bottom sheet on phones, centered dialog on larger screens. Keyboard focus
 * moves into it and stays there (Tab wraps), returns to where it was on
 * close, and Escape closes only the topmost dialog.
 */
/**
 * True while it's the viewer's turn at the table. Open dialogs show a
 * "Your turn" strip, so a sheet never hides the action from you.
 */
export const YourTurnContext = createContext(false);

export function Modal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose?: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const yourTurn = useContext(YourTurnContext);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const me = Symbol(title);
    modalStack.push(me);
    const returnTo = document.activeElement as HTMLElement | null;
    const el = panel.current;
    // Focus an autofocused field if there is one, else the dialog itself.
    if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (modalStack[modalStack.length - 1] !== me) return;
      if (e.key === "Escape" && close.current) {
        e.stopPropagation();
        close.current();
      } else if (e.key === "Tab" && el) {
        const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null);
        if (items.length === 0) return;
        const first = items[0]!;
        const last = items[items.length - 1]!;
        if (e.shiftKey && (document.activeElement === first || document.activeElement === el)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      modalStack.splice(modalStack.indexOf(me), 1);
      if (returnTo?.isConnected) returnTo.focus({ preventScroll: true });
    };
  }, [title]);

  return (
    <div className="scrim-in fixed inset-0 z-40 flex items-end justify-center bg-black/70 sm:items-center sm:p-4" onClick={onClose}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`sheet-in scroll-quiet w-full ${wide ? "sm:max-w-2xl" : "sm:max-w-md"} max-h-sheet overflow-y-auto overscroll-contain rounded-t-[20px] bg-graphite-850 shadow-[inset_0_1px_0_rgb(255_255_255/.06),0_0_0_1px_rgb(255_255_255/.06),var(--shadow-3)] safe-bottom outline-none sm:rounded-[20px]`}
      >
        <div className="sticky top-0 z-10 flex flex-col bg-graphite-850/95 backdrop-blur">
          {/* A grabber, so phones read it as a sheet. */}
          <span aria-hidden className="mx-auto mt-2 h-1 w-9 rounded-full bg-white/15 sm:hidden" />
          <div className="flex items-center justify-between gap-2 py-1.5 pl-5 pr-2">
          <h2 className="font-display text-[19px] font-medium tracking-[-0.01em] text-ivory-50">{title}</h2>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-11 items-center justify-center rounded-[10px] text-ivory-500 transition-colors hover:bg-white/[.06] hover:text-ivory-100"
              aria-label="Close"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
              </svg>
            </button>
          )}
          </div>
          <div className="mx-5 h-px bg-white/[.06]" aria-hidden />
          <div role="status" className="contents">
            {yourTurn && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="turn-arrive mx-3 mt-2 flex min-h-11 items-center justify-between gap-3 rounded-[12px] bg-ivory-100 px-4 text-left text-[14px] font-semibold text-on-light"
              >
                <span>It&apos;s your turn</span>
                <span className="text-[13px] font-medium text-graphite-600">Back to the table →</span>
              </button>
            )}
          </div>
        </div>
        <div className="px-5 pb-5 pt-4">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[13px] font-medium text-ivory-400">{label}</span>
      {children}
      {error ? (
        <span className="text-xs text-oxblood-400" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span className="text-xs text-ivory-500">{hint}</span>
      ) : null}
    </label>
  );
}

export const inputClass =
  "w-full min-h-11 rounded-[10px] border border-white/[.08] bg-graphite-950/70 px-3 py-2 text-ivory-50 placeholder:text-ivory-600 shadow-[inset_0_1px_2px_rgb(0_0_0/.35)] outline-none transition-colors focus:border-ivory-200/60 focus-visible:outline-none tabular disabled:opacity-40";

/**
 * A chip amount field. Keeps the typed text; reports cents (or null while
 * the text isn't a valid amount).
 */
export function ChipInput({
  text,
  onText,
  centMode,
  placeholder,
  className = "",
  autoFocus,
  ariaLabel,
}: {
  text: string;
  onText: (text: string, amount: number | null) => void;
  /** Cent mode on: decimals allowed and multiplied by 100. Off: whole numbers. */
  centMode: boolean;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
  ariaLabel?: string;
}) {
  return (
    <input
      inputMode={centMode ? "decimal" : "numeric"}
      autoComplete="off"
      className={`${inputClass} ${className}`}
      value={text}
      placeholder={placeholder}
      autoFocus={autoFocus}
      aria-label={ariaLabel}
      onChange={(e) => onText(e.target.value, parseChips(e.target.value, centMode))}
    />
  );
}

export { chipsToInput };

export function Toggle({
  label,
  checked,
  onChange,
  hint,
  disabledReason,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint?: string;
  /** When set, the toggle is greyed out and shows why. */
  disabledReason?: string;
}) {
  const id = useId();
  const disabled = !!disabledReason;
  return (
    <div className={`flex items-center justify-between gap-4 py-2.5 ${disabled ? "opacity-50" : ""}`} title={disabledReason}>
      <label htmlFor={id} className="flex flex-col gap-0.5">
        <span className="text-sm text-ivory-100">{label}</span>
        {(disabledReason ?? hint) && <span className="text-xs leading-snug text-ivory-500">{disabledReason ?? hint}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-[26px] w-[46px] shrink-0 rounded-full transition-colors duration-200 before:absolute before:-inset-x-1 before:-inset-y-2.5 before:content-[''] ${checked ? "bg-sage-500" : "bg-graphite-600"}`}
      >
        <span
          className={`absolute top-[3px] h-5 w-5 rounded-full bg-ivory-50 shadow-[0_1px_3px_rgb(0_0_0/.45)] transition-[left] duration-200 ease-[var(--ease-out)] ${checked ? "left-[23px]" : "left-[3px]"}`}
        />
      </button>
    </div>
  );
}

/** A button that needs a second tap, instead of a blocking confirm() dialog. */
export function ConfirmButton({ label, confirm, onConfirm, variant = "danger" }: { label: string; confirm: string; onConfirm: () => void; variant?: "danger" | "secondary" }) {
  const [armed, setArmed] = useState(false);
  return (
    <Button
      variant={armed ? "danger" : variant === "danger" ? "secondary" : variant}
      onClick={() => {
        if (armed) onConfirm();
        setArmed(!armed);
      }}
      onBlur={() => setArmed(false)}
    >
      {armed ? confirm : label}
    </Button>
  );
}

/**
 * Copies text. The Clipboard API needs a secure context (https or localhost);
 * elsewhere (e.g. a LAN address) fall back to a hidden textarea.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the textarea.
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

/** "Copy link" for the table URL; shows "Copied" briefly. */
const canShareSnapshot = () => typeof navigator !== "undefined" && typeof navigator.share === "function";
const noSubscribe = () => () => {};

/**
 * Invite friends: Copy link, plus Share (the phone's share sheet: Messages,
 * WhatsApp…) where the browser has one.
 */
export function CopyLinkButton() {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const canShare = useSyncExternalStore(noSubscribe, canShareSnapshot, () => false);
  return (
    <div className="mt-2 flex items-center justify-center gap-2">
      <Button
        variant="primary"
        className="min-h-11 px-5"
        aria-live="polite"
        onClick={async () => {
          setState((await copyText(window.location.href)) ? "copied" : "failed");
          setTimeout(() => setState("idle"), 1_500);
        }}
      >
        {state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy: use the address bar" : "Copy link"}
      </Button>
      {canShare && (
        <Button
          className="min-h-11 px-5"
          onClick={() => {
            // Dismissing the share sheet rejects; that's fine.
            navigator.share({ title: "GaragePoker table", text: "Join my poker table", url: window.location.href }).catch(() => {});
          }}
        >
          Share
        </Button>
      )}
    </div>
  );
}
