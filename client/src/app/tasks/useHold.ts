import { useEffect, useRef, useState } from 'react';

interface HoldOptions {
  /** Progress per second while held (1 = full in one second). */
  fillPerSec: number;
  /** Progress per second lost while released. */
  decayPerSec?: number;
  /** The loop runs only while active (stop it once the task is done). */
  active?: boolean;
  /** Every frame, outside React render: play sounds, finish the task, or return an override value. */
  onFrame?: (next: number, prev: number, holding: boolean) => number | void;
  /** When the button is released. */
  onRelease?: (progress: number) => void;
}

/** Shared "press and hold" mechanic, driven by requestAnimationFrame. */
export function useHold({
  fillPerSec,
  decayPerSec = 0,
  active = true,
  onFrame,
  onRelease,
}: HoldOptions) {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const value = useRef(0);
  const holdingRef = useRef(false);
  const callbacks = useRef({ onFrame, onRelease });

  useEffect(() => {
    callbacks.current = { onFrame, onRelease };
  });

  useEffect(() => {
    if (!active) return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const prev = value.current;
      let next = holdingRef.current ? prev + fillPerSec * dt : Math.max(0, prev - decayPerSec * dt);
      const override = callbacks.current.onFrame?.(next, prev, holdingRef.current);
      if (typeof override === 'number') next = override;
      value.current = next;
      setProgress(next);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [active, decayPerSec, fillPerSec]);

  const press = () => {
    if (holdingRef.current) return;
    holdingRef.current = true;
    setHolding(true);
  };
  const release = () => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    setHolding(false);
    callbacks.current.onRelease?.(value.current);
  };

  /** Spread onto the hold button: mouse, touch and keyboard (Space / Enter). */
  const bind = {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      press();
    },
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: release,
    onKeyDown: (e: React.KeyboardEvent) => {
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
        e.preventDefault();
        press();
      }
    },
    onKeyUp: release,
  };

  return { progress, holding, bind };
}

/** Plays a tick each time progress crosses a 10% step. */
export function tickOnSteps(prev: number, next: number, play: () => void, steps = 10): void {
  if (Math.floor(next * steps) > Math.floor(prev * steps)) play();
}
