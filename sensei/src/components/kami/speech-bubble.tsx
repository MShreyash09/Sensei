"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";

export interface SpeechBubbleProps {
  /** What is said. Typed out one character at a time. */
  children: string;
  /** speech: a smooth oval. thought: a cloud. shout: a spiky burst. */
  variant?: "speech" | "thought" | "shout";
  /** Which way the tail points, below the bubble. */
  tail?: "left" | "right" | "none";
  /** Typing speed in characters per second. */
  cps?: number;
  /** Start typing on mount, or when scrolled into view. */
  trigger?: "mount" | "inView";
  /** Bubble fill. */
  fill?: string;
  /** Outline and text colour. */
  ink?: string;
  className?: string;
}

/** A manga speech bubble (吹き出し) that pops in and types its line. The outline is drawn to fit the text. */
export function SpeechBubble({
  children: text,
  variant = "speech",
  tail = "left",
  cps = 30,
  trigger = "inView",
  fill = "#fff",
  ink = "#000",
  className = "",
}: SpeechBubbleProps) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box, { once: true, amount: 0.6 });
  const go = trigger === "mount" || inView;
  const [size, setSize] = useState({ w: 0, h: 0 });
  const chars = Array.from(text);
  const [n, setN] = useState(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.offsetWidth, h: el.offsetHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!go) return;
    if (reduce) return setN(chars.length);
    setN(0);
    const id = setInterval(() => setN((v) => (v < chars.length ? v + 1 : v)), 1000 / cps);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [go, text, cps, reduce]);

  const shout = variant === "shout";
  return (
    <motion.div
      ref={box}
      className={`relative inline-block max-w-xs px-8 py-5 text-center leading-snug ${shout ? "font-black uppercase" : "font-semibold"} ${className}`}
      style={{ color: ink }}
      initial={reduce ? false : { scale: 0.5, opacity: 0 }}
      animate={go ? { scale: 1, opacity: 1, rotate: shout && !reduce ? [0, -3, 3, -2, 0] : 0 } : undefined}
      transition={{ type: "spring", stiffness: 500, damping: 22, rotate: { duration: 0.4 } }}
    >
      {size.w > 0 && (
        <svg aria-hidden className="pointer-events-none absolute left-0 top-0 overflow-visible" width={size.w} height={size.h}>
          <Shape variant={variant} tail={tail} w={size.w} h={size.h} fill={fill} ink={ink} />
        </svg>
      )}
      {/* Untyped characters stay in place, invisibly, so the bubble never resizes while typing. Screen readers get the whole line. */}
      <span className="relative">
        {chars.slice(0, n).join("")}
        <span className="opacity-0">{chars.slice(n).join("")}</span>
      </span>
    </motion.div>
  );
}

function Shape({ variant, tail, w, h, fill, ink }: { variant: string; tail: string; w: number; h: number; fill: string; ink: string }) {
  const cx = w / 2;
  const cy = h / 2;
  const side = tail === "left" ? -1 : 1;
  const on = (rx: number, ry: number, deg: number): [number, number] => [
    cx + rx * Math.cos((deg * Math.PI) / 180),
    cy + ry * Math.sin((deg * Math.PI) / 180),
  ];
  const pt = ([x, y]: [number, number]) => `${x.toFixed(1)} ${y.toFixed(1)}`;

  if (variant === "thought") {
    const rx = w / 2;
    const ry = h / 2;
    const perim = 2 * Math.PI * Math.sqrt((rx * rx + ry * ry) / 2);
    const count = Math.max(8, Math.round(perim / 34));
    const rb = (perim / count) * 0.62;
    const bumps = Array.from({ length: count }, (_, i) => on(rx * 0.95, ry * 0.92, (i / count) * 360));
    return (
      <>
        {/* Ink bumps underneath, paper bumps on top: leaves a scalloped outline */}
        {bumps.map(([x, y], i) => (
          <circle key={`o${i}`} cx={x} cy={y} r={rb + 2.5} fill={ink} />
        ))}
        {bumps.map(([x, y], i) => (
          <circle key={`i${i}`} cx={x} cy={y} r={rb} fill={fill} />
        ))}
        <ellipse cx={cx} cy={cy} rx={rx * 0.95} ry={ry * 0.92} fill={fill} />
        {tail !== "none" && (
          <g fill={fill} stroke={ink} strokeWidth="2.5">
            <circle cx={cx + side * w * 0.3} cy={h + rb + 8} r="7" />
            <circle cx={cx + side * w * 0.38} cy={h + rb + 24} r="4" />
          </g>
        )}
      </>
    );
  }

  if (variant === "shout") {
    const rx = w / 2;
    const ry = h / 2;
    const count = Math.max(14, Math.round((Math.PI * (rx + ry)) / 26));
    const aim = tail === "left" ? 120 : 60;
    const spikes = Array.from({ length: count }, (_, i) => {
      const deg = (i / count) * 360;
      const near = tail !== "none" && Math.abs(((deg - aim + 540) % 360) - 180) < 180 / count;
      // Deterministic jitter, so the outline doesn't change on re-render.
      const r = near ? 1.75 : i % 2 ? 1.02 : 1.24 + 0.1 * Math.sin(i * 12.9898);
      return pt(on(rx * r, ry * r, deg));
    });
    return <polygon points={spikes.join(" ")} fill={fill} stroke={ink} strokeWidth="3" strokeLinejoin="miter" />;
  }

  // speech
  const rx = (w / 2) * 1.06;
  const ry = (h / 2) * 1.12;
  const a = on(rx, ry, side < 0 ? 105 : 75);
  const b = on(rx, ry, side < 0 ? 125 : 55);
  const tip: [number, number] = [cx + side * w * 0.34, cy + ry + 26];
  // One continuous outline avoids an ellipse stroke crossing the tail opening.
  if (tail === "none") return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} stroke={ink} strokeWidth="2.5" />;
  return (
    <path
      d={`M${pt(a)}A${rx} ${ry} 0 1 ${side < 0 ? 0 : 1} ${pt(b)}L${pt(tip)}Z`}
      fill={fill}
      stroke={ink}
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
  );
}
