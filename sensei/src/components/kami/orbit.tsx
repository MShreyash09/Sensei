"use client";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { advance, orbit } from "@/lib/orbit";
import styles from "./orbit.module.css";

export function OrbitPanel() {
  const [mass, setMass] = useState(1),
    [radius, setRadius] = useState(2);
  const reduce = useReducedMotion();
  const [playing, setPlaying] = useState<boolean | null>(null);
  const running = playing ?? !reduce;
  const angle = useRef(0),
    satellite = useRef<SVGGElement>(null);
  const { minutes, speed, gravity } = orbit(mass, radius);
  const r = radius * 34;
  useEffect(() => {
    const target = satellite.current;
    if (!target || !running) return;
    let id = 0,
      last: number | undefined;
    function tick(now: number) {
      angle.current = advance(
        angle.current,
        Math.max(0, Math.min(now - (last ?? now), 100)) / 1000,
        minutes,
      );
      target?.setAttribute("transform", "rotate(" + angle.current + ")");
      last = now;
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running, minutes]);
  return (
    <section
      aria-label="Gravity lab"
      className={styles.lab}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className={styles.sky}>
        <strong>01 / ORBIT LAB</strong>
        <svg
          viewBox="-190 -158 380 316"
          role="img"
          aria-label="Satellite in a circular orbit. Pink arrow points toward the planet."
        >
          {Array.from({ length: 88 }, (_, i) => (
            <circle
              key={i}
              cx={((i * 83) % 379) - 189}
              cy={((i * i * 31) % 313) - 155}
              r={i % 4 === 0 ? 1.3 : 0.6}
              fill="white"
            />
          ))}
          <circle
            r={r}
            fill="none"
            stroke="#ffdb57"
            strokeWidth="1.6"
            strokeDasharray="5 4"
          />
          <circle r="34" fill="#58dcff" stroke="white" strokeWidth="2" />
          <path
            fill="#152b70"
            d="M-30 -14 Q-4 14 20 -26 A33 33 0 1 1 -30 -14"
          />
          <path
            fill="#73eeab"
            d="M-28 -13L-18 -26L0 -23L6 -13L-3 -7L0 0L-14 6L-18 -9Z M-10 8L6 3L15 10L1 26Z"
          />
          <g ref={satellite}>
            <g transform={`translate(0 ${-r})`}>
              <path
                d="M0 7V24 M-4 19L0 24L4 19"
                stroke="#ff608a"
                strokeWidth="3"
                fill="none"
              />
              <path
                fill="#72bdff"
                stroke="white"
                d="M-21 -5h15v10h-15z M6 -5h15v10h-15z"
              />
              <rect
                x="-6"
                y="-7"
                width="12"
                height="14"
                rx="2"
                fill="#ffda54"
                stroke="white"
              />
            </g>
          </g>
        </svg>
        <small>1 second = 30 orbital minutes</small>
      </div>
      <div className={styles.controls}>
        <h3>Can you halve the orbit time?</h3>
        <p>Try four times the mass at the same radius.</p>
        <label>
          Planet mass <b>{mass} × Earth</b>
          <input
            type="range"
            aria-label="Planet mass"
            min=".5"
            max="4"
            step=".25"
            value={mass}
            onChange={(e) => setMass(+e.target.value)}
          />
        </label>
        <label>
          Orbit radius <b>{radius} × Earth radius</b>
          <input
            type="range"
            aria-label="Orbit radius"
            min="1.5"
            max="4"
            step=".25"
            value={radius}
            onChange={(e) => setRadius(+e.target.value)}
          />
        </label>
        <output>
          <span>
            Period<b>{minutes.toFixed(1)} min</b>
          </span>
          <span>
            Speed<b>{speed.toFixed(2)} km/s</b>
          </span>
          <span>
            Gravity<b>{gravity.toFixed(2)} m/s²</b>
          </span>
        </output>
        <p>
          {mass === 4 && radius === 2
            ? "Solved! Double the speed, half the time. "
            : ""}
          Speed adjusts to keep the orbit circular. Radius starts at the
          planet’s center.
        </p>
        <button onClick={() => setPlaying(!running)}>
          {running ? "Pause" : "Play"}
        </button>
        <button
          onClick={() => {
            setMass(1);
            setRadius(2);
            angle.current = 0;
            satellite.current?.setAttribute("transform", "rotate(0)");
            setPlaying(null);
          }}
        >
          Reset
        </button>
      </div>
    </section>
  );
}
