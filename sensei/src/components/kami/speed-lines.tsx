"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";

export interface SpeedLinesProps {
  /** When the lines rush in: always, while hovered, or while the page is scrolling. */
  trigger?: "always" | "hover" | "scroll";
  /** How close the lines reach the focus point when active, 0 to 1. */
  intensity?: number;
  /** Number of lines. */
  count?: number;
  /** Line colour. Defaults to the current text colour. */
  color?: string;
  /** Focus point, in percent of the box. */
  focus?: { x: number; y: number };
  /** Redraw the lines while active, so they "boil" like hand-drawn animation. */
  boil?: boolean;
  className?: string;
  children?: ReactNode;
}

/** Manga focus lines (集中線): thin ink wedges converging on a point. Wrap any content with it. */
export function SpeedLines({
  trigger = "hover",
  intensity = 0.7,
  count = 120,
  color = "currentColor",
  focus = { x: 50, y: 50 },
  boil = true,
  className = "",
  children,
}: SpeedLinesProps) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [active, setActive] = useState(trigger === "always");
  const [d, setD] = useState("");

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.offsetWidth, h: el.offsetHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (trigger !== "scroll") return setActive(trigger === "always");
    let t: ReturnType<typeof setTimeout>;
    const on = () => {
      setActive(true);
      clearTimeout(t);
      t = setTimeout(() => setActive(false), 220);
    };
    window.addEventListener("scroll", on, { passive: true });
    return () => {
      window.removeEventListener("scroll", on);
      clearTimeout(t);
    };
  }, [trigger]);

  // Lines are random, so they're drawn after mount (no SSR mismatch) and redrawn while boiling.
  useEffect(() => {
    const { w, h } = size;
    if (!w || !h) return;
    const draw = () => setD(wedges(w, h, (focus.x / 100) * w, (focus.y / 100) * h, count, active ? intensity : 0));
    draw();
    if (!active || !boil || reduce) return;
    const id = setInterval(draw, 90);
    return () => clearInterval(id);
  }, [size, active, intensity, count, focus.x, focus.y, boil, reduce]);

  const hover = trigger === "hover";
  return (
    <div
      ref={box}
      className={`relative isolate ${className}`}
      onPointerEnter={hover ? () => setActive(true) : undefined}
      onPointerLeave={hover ? () => setActive(false) : undefined}
    >
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 size-full transition-opacity duration-300"
        style={{ opacity: active ? 1 : 0.3 }}
        viewBox={`0 0 ${size.w || 1} ${size.h || 1}`}
      >
        <path d={d} fill={color} />
      </svg>
      {children}
    </div>
  );
}

/** One path of thin wedges: sharp at the inner end, widening to beyond the edge. */
function wedges(w: number, h: number, fx: number, fy: number, count: number, intensity: number) {
  const R = Math.hypot(Math.max(fx, w - fx), Math.max(fy, h - fy)) * 1.05;
  // At rest the lines stay near the edges; active, they reach in toward the focus.
  const base = 0.62 - 0.42 * intensity;
  let d = "";
  for (let i = 0; i < count; i++) {
    const a = ((i + Math.random()) / count) * Math.PI * 2;
    const da = (0.002 + Math.random() * 0.012) * Math.PI;
    const r0 = R * (base + Math.random() * 0.3);
    const p = (ang: number, r: number) => `${(fx + Math.cos(ang) * r).toFixed(1)} ${(fy + Math.sin(ang) * r).toFixed(1)}`;
    d += `M${p(a, r0)}L${p(a - da, R)}L${p(a + da, R)}Z`;
  }
  return d;
}
