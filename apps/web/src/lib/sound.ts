"use client";

/**
 * GaragePoker's only sound: a soft two-note chime when it becomes your turn,
 * synthesised (no audio files to load). Off with the Sound toggle. Browsers
 * only allow audio after the page has been tapped or clicked; until then
 * it's silent, which is fine.
 */
let ctx: AudioContext | null = null;

function audioContext(): AudioContext | null {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  return ctx;
}

/**
 * Browsers only start audio after a tap or key press, so the context is
 * created (or resumed) on the first one; a chime before that stays silent
 * rather than logging autoplay warnings.
 */
let unlocked = false;
export function unlockAudioOnFirstGesture(): void {
  if (unlocked || typeof window === "undefined") return;
  unlocked = true;
  const unlock = () => {
    try {
      const c = audioContext();
      if (c?.state === "suspended") void c.resume();
    } catch {
      // No audio.
    }
  };
  window.addEventListener("pointerdown", unlock, { once: true, capture: true });
  window.addEventListener("keydown", unlock, { once: true, capture: true });
}

export function playTurnChime(): void {
  try {
    // Not unlocked by a gesture yet: stay silent.
    if (!ctx || ctx.state !== "running") return;
    const t0 = ctx.currentTime + 0.01;
    // A fifth, quiet, with a quick attack and a soft tail: noticeable, not alarming.
    for (const [freq, at] of [
      [659.25, 0],
      [987.77, 0.09],
    ] as const) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, t0 + at);
      gain.gain.linearRampToValueAtTime(0.07, t0 + at + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 0.45);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0 + at);
      osc.stop(t0 + at + 0.5);
    }
  } catch {
    // No audio: nothing to do.
  }
}
