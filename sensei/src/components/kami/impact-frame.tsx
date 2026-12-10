"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export interface ImpactFrameProps {
  /** Set to true to hit. Set it back to false in `onComplete`. */
  open: boolean;
  /** Fires once the frame has faded out. */
  onComplete?: () => void;
  /** Text slammed onto the screen. Pass "" for none. */
  text?: string;
  /** Screen shake strength in px. 0 = no shake. */
  shake?: number;
  /** Playback speed multiplier. 2 = twice as fast. */
  speed?: number;
  /** Text glow colour. */
  accent?: string;
}

// Frame timings in ms at speed 1: invert, focus lines, invert, then the text holds.
// Three flashes in total, which stays within the WCAG limit of three flashes per second.
const FRAMES = [0, 70, 140, 210];
const END = 650;

/** An anime impact frame (衝撃): the screen inverts, cuts to ink focus lines, shakes, and a sound effect slams in. */
export function ImpactFrame({ open, onComplete, text = "ドン!!", shake = 14, speed = 1, accent = "#ff3d7f" }: ImpactFrameProps) {
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [frame, setFrame] = useState(-1);
  const cb = useRef(onComplete);
  cb.current = onComplete;

  useEffect(() => {
    if (!open) {
      setFrame(-1);
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms / speed));
    let anim: Animation | undefined;

    if (reduce) {
      setFrame(3);
    } else {
      FRAMES.forEach((ms, i) => at(ms, () => setFrame(i)));
      if (shake) {
        // Decaying jitter on the whole page.
        const keys = Array.from({ length: 9 }, (_, i) => {
          const k = shake * (1 - i / 8);
          return { transform: `translate(${(Math.random() - 0.5) * 2 * k}px, ${(Math.random() - 0.5) * 2 * k}px)` };
        });
        anim = document.body.animate(keys, { duration: 420 / speed, delay: 60 / speed });
      }
    }
    at(END, () => setFrame(-1));
    return () => {
      timers.forEach(clearTimeout);
      anim?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const lines = useMemo(() => (frame === 1 ? focusLines() : ""), [frame]);

  if (!mounted) return null;
  return createPortal(
    <AnimatePresence onExitComplete={() => cb.current?.()}>
      {frame >= 0 && (
        <motion.div
          key="impact"
          aria-hidden
          className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 / speed }}
        >
          {(frame === 0 || frame === 2) && (
            <div
              className="absolute inset-0"
              style={{ backdropFilter: "invert(1) grayscale(1) contrast(1.6)", WebkitBackdropFilter: "invert(1) grayscale(1) contrast(1.6)" }}
            />
          )}
          {frame === 1 && (
            <svg className="absolute inset-0 size-full bg-white" viewBox="-50 -50 100 100" preserveAspectRatio="xMidYMid slice">
              <path d={lines} fill="#000" />
            </svg>
          )}
          {text && (
            <div className="absolute inset-0 grid place-items-center">
              <motion.span
                className="font-extrabold leading-none"
                style={{
                  fontFamily: "'Shippori Mincho', 'Noto Serif JP', serif",
                  fontSize: "clamp(4rem, 16vw, 11rem)",
                  color: frame === 1 ? "#000" : "#fff",
                  WebkitTextStroke: `6px ${frame === 1 ? "#fff" : "#000"}`,
                  paintOrder: "stroke fill",
                  textShadow: `0 0 40px ${accent}`,
                }}
                initial={{ scale: reduce ? 1 : 2.2, rotate: -8, opacity: 0 }}
                animate={{ scale: 1, rotate: -8, opacity: 1 }}
                transition={{ duration: reduce ? 0.2 : 0.14 / speed, ease: [0.2, 0, 0, 1] }}
              >
                {text}
              </motion.span>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function focusLines() {
  let d = "";
  for (let i = 0; i < 140; i++) {
    const a = ((i + Math.random()) / 140) * Math.PI * 2;
    const da = 0.004 + Math.random() * 0.02;
    const r0 = 14 + Math.random() * 18;
    const p = (ang: number, r: number) => `${(Math.cos(ang) * r).toFixed(2)} ${(Math.sin(ang) * r).toFixed(2)}`;
    d += `M${p(a, r0)}L${p(a - da, 90)}L${p(a + da, 90)}Z`;
  }
  return d;
}
