"use client";

import { useEffect, useId, useMemo, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";

export interface AuraButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "color"> {
  /** Fires when the aura is fully charged. */
  onCharge: () => void;
  /** How long to hold, in ms. */
  holdMs?: number;
  /** Aura colour, as a 6-digit hex. */
  color?: string;
  /** Word shouted when the charge releases. Pass "" for none. */
  cry?: string;
  children: ReactNode;
}

const rand = (i: number, k: number) => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return +(v - Math.floor(v)).toFixed(3);
};

// Cut corners, like a System window.
const CHAMFER = "polygon(12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%, 0 12px)";

/** A Shadow Monarch hold-to-activate button: shadow smoke stirs on hover, surges while held, and bursts when fully charged. */
export function AuraButton({
  onCharge,
  holdMs = 1200,
  color = "#9b4dff",
  cry = "ARISE",
  children,
  className = "",
  disabled,
  ...rest
}: AuraButtonProps) {
  const reduce = useReducedMotion();
  const uid = useId().replace(/:/g, "");
  const charge = useMotionValue(0);
  const hover = useMotionValue(0);
  const shakeX = useMotionValue(0);
  const holding = useRef(false);
  const raf = useRef(0);
  const last = useRef(0);
  const cb = useRef(onCharge);
  cb.current = onCharge;
  const [bursts, setBursts] = useState(0);
  const [shout, setShout] = useState(false);

  // Hover wakes the aura; charging drives it the rest of the way.
  const aura = useTransform(() => Math.max(hover.get() * 0.7, charge.get()));
  const smokeScale = useTransform(aura, (a) => 0.85 + a * 0.45);
  const smokeRise = useTransform(aura, (a) => `${-a * 18}%`);
  const glowOpacity = useTransform(aura, (a) => 0.15 + a * 0.75);
  const inner = useTransform(aura, (a) => `inset 0 0 ${a * 26}px ${color}88`);
  const textGlow = useTransform(aura, (a) => `0 0 ${4 + a * 14}px ${color}`);
  const bar = useTransform(charge, (c) => c);

  const setHover = (on: boolean) => animate(hover, on ? 1 : 0, { duration: reduce ? 0 : 0.4 });

  // Charges while held, drains twice as fast when let go.
  const tick = (now: number) => {
    const dt = Math.min(now - last.current, 50);
    last.current = now;
    let c = charge.get() + (holding.current ? dt / holdMs : -dt / (holdMs / 2));
    if (c >= 1) {
      c = 0;
      holding.current = false; // must release and press again to recharge
      setBursts((b) => b + 1);
      if (cry) setShout(true);
      cb.current();
    }
    c = Math.max(0, c);
    charge.set(c);
    shakeX.set(!reduce && c > 0.55 ? (Math.random() - 0.5) * 5 * c : 0);
    raf.current = c > 0 || holding.current ? requestAnimationFrame(tick) : 0;
  };

  const start = () => {
    if (disabled) return;
    holding.current = true;
    if (!raf.current) {
      last.current = performance.now();
      raf.current = requestAnimationFrame(tick);
    }
  };
  const stop = () => {
    holding.current = false;
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  useEffect(() => {
    if (!shout) return;
    const t = setTimeout(() => setShout(false), 900);
    return () => clearTimeout(t);
  }, [shout, bursts]);

  const embers = useMemo(
    () =>
      // Seeded, not Math.random, so the server HTML matches the first client render.
      Array.from({ length: 14 }, (_, i) => ({
        x: 5 + rand(i, 1) * 90,
        drift: (rand(i, 2) - 0.5) * 30,
        d: 1 + rand(i, 3) * 1.2,
        delay: rand(i, 4) * 1.5,
        size: 2 + rand(i, 5) * 3,
      })),
    [],
  );

  return (
    <motion.span className="relative inline-grid" style={{ x: shakeX }}>
      {/* Shadow smoke: noise-warped purple and black, rising off the button */}
      <svg aria-hidden width="0" height="0" className="absolute">
        <filter id={`smoke-${uid}`} x="-30%" y="-30%" width="160%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency="0.025 0.07" numOctaves="3" seed="7" result="noise">
            {!reduce && <animate attributeName="baseFrequency" dur="3.5s" values="0.025 0.07;0.03 0.1;0.025 0.07" repeatCount="indefinite" />}
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="28" xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation="1.2" />
        </filter>
      </svg>
      <motion.span
        aria-hidden
        className="pointer-events-none absolute -inset-x-6 -bottom-4 -top-14"
        style={{
          opacity: aura,
          scale: smokeScale,
          y: smokeRise,
          originY: 1,
          filter: `url(#smoke-${uid})`,
          background: `radial-gradient(ellipse 45% 55% at 50% 72%, #05010a 0%, #05010a 30%, transparent 62%), radial-gradient(ellipse 55% 70% at 50% 68%, ${color} 0%, #4b1580 45%, transparent 72%)`,
          maskImage: "linear-gradient(to top, #000 55%, transparent)",
          WebkitMaskImage: "linear-gradient(to top, #000 55%, transparent)",
        }}
      />

      {/* Embers drifting up */}
      {!reduce && (
        <motion.span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-1/2 h-[180%]" style={{ opacity: aura }}>
          {embers.map((e, i) => (
            <motion.span
              key={i}
              className="absolute bottom-0 rounded-full"
              style={{ left: `${e.x}%`, width: e.size, height: e.size, background: "#e3c8ff", boxShadow: `0 0 8px 2px ${color}` }}
              animate={{ y: [0, -80], x: [0, e.drift], opacity: [0, 1, 0] }}
              transition={{ duration: e.d, delay: e.delay, repeat: Infinity, ease: "easeOut" }}
            />
          ))}
        </motion.span>
      )}

      {/* Release: shockwave and the cry */}
      {bursts > 0 && (
        <motion.span
          key={bursts}
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ clipPath: CHAMFER, boxShadow: `inset 0 0 0 2px ${color}, 0 0 30px ${color}`, background: `${color}33` }}
          initial={{ scale: 1, opacity: 1 }}
          animate={{ scale: 2.2, opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      )}
      <AnimatePresence>
        {shout && (
          <motion.span
            key={bursts}
            aria-hidden
            className="pointer-events-none absolute bottom-full left-1/2 mb-3 whitespace-nowrap text-2xl font-black italic tracking-[0.3em]"
            style={{ x: "-50%", color: "#f3e8ff", textShadow: `0 0 12px ${color}, 0 0 28px ${color}` }}
            initial={{ opacity: 0, scale: 1.6, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
          >
            {cry}
          </motion.span>
        )}
      </AnimatePresence>

      {/* Outer glow (outside the button, so the cut corners don't clip it) */}
      <motion.span aria-hidden className="pointer-events-none absolute -inset-2 blur-xl" style={{ background: color, opacity: glowOpacity }} />

      <button
        type="button"
        aria-describedby={`hint-${uid}`}
        disabled={disabled}
        className={`relative touch-none select-none overflow-hidden bg-[#0a0612] px-8 py-3 font-bold uppercase tracking-[0.2em] text-[#efe3ff] disabled:opacity-50 ${className}`}
        style={{ clipPath: CHAMFER }}
        onPointerEnter={() => setHover(true)}
        onPointerLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => {
          setHover(false);
          stop();
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          start();
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
        onLostPointerCapture={stop}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if ((e.key === " " || e.key === "Enter") && !e.repeat) {
            e.preventDefault();
            start();
          }
        }}
        onKeyUp={(e) => (e.key === " " || e.key === "Enter") && stop()}
        {...rest}
      >
        {/* Purple edge, drawn inside the cut corners */}
        <span aria-hidden className="absolute inset-0" style={{ clipPath: CHAMFER, background: color, opacity: 0.9 }} />
        <motion.span aria-hidden className="absolute inset-[1.5px] bg-[#0a0612]" style={{ clipPath: CHAMFER, boxShadow: inner }} />
        <motion.span className="relative" style={{ textShadow: textGlow }}>
          {children}
        </motion.span>
        {/* Charge meter */}
        <motion.span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] origin-left" style={{ background: color, scaleX: bar, boxShadow: `0 0 8px ${color}` }} />
        <span id={`hint-${uid}`} className="sr-only">
          Press and hold to activate.
        </span>
      </button>
    </motion.span>
  );
}
