"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { MangaPanels, type MangaPanel } from "@/components/kami/manga-panel";
import { OrbitPanel } from "./orbit";
import { paginate, placeholders, rowSizes } from "@/lib/pages";

/** Wide enough for two pages side by side. */
const SPREAD_PX = 900;
const BOOK_WIDTH = "min(1180px, calc(100cqw - 32px))";
const PENDING: MangaPanel = { title: "", pending: true };

/**
 * A manga book: panels laid out on pages of 4-6, read left to right. Two pages sit side by side as a spread when
 * there's room, one page at a time otherwise. Flip with the arrows, the keyboard, or a swipe.
 * Breaks out of a narrow chat column up to the nearest CSS container's width.
 */
export function MangaBook({ panels, streaming, simulation }: { simulation?: "gravity"; panels: MangaPanel[]; streaming: boolean }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [perView, setPerView] = useState(1);
  const [at, setAt] = useState(0);
  const [dir, setDir] = useState(1);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setPerView(e.contentRect.width >= SPREAD_PX ? 2 : 1));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Empty slots for panels still on their way, so the page keeps its shape while it streams.
  const slots = [...panels, ...Array.from({ length: placeholders(panels.length, streaming) }, () => PENDING)];
  const pages = paginate(slots, streaming);
  const pictures = panels.some((p) => p.image);
  // Spreads start on an even page; clamp when the page count or view changes.
  const last = Math.max(0, pages.length - perView);
  const start = Math.min(at - (at % perView), last - (last % perView));
  const shown = pages.slice(start, start + perView);
  const go = (step: number) => {
    const next = start + step * perView;
    if (next < 0 || next >= pages.length) return;
    setDir(step);
    setAt(next);
  };

  return (
    <div
      ref={ref}
      tabIndex={0}
      aria-roledescription="manga book"
      aria-label={`Manga, page ${start + 1} of ${pages.length}`}
      aria-busy={streaming}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
      className="manga-book relative py-2 outline-none [perspective:2000px] focus-visible:ring-2 focus-visible:ring-[#ff3d7f]"
      // One page reads fine in the chat column; only a spread needs to break out of it.
      style={
        (pages.length > 1 ? { width: BOOK_WIDTH, marginInline: `calc((100% - ${BOOK_WIDTH}) / 2)` } : undefined) as CSSProperties
      }
    >
      {simulation === "gravity" && <OrbitPanel />}
      <AnimatePresence mode="popLayout" initial={false} custom={dir}>
        <motion.div
          key={start}
          custom={dir}
          className={`grid gap-0 ${perView === 2 ? "grid-cols-2" : "grid-cols-1"}`}
          // Pages turn on the spine: from the right edge going forward, from the left going back.
          variants={{
            enter: (d: number) => ({ rotateY: d * 70, opacity: 0, transformOrigin: d > 0 ? "0% 50%" : "100% 50%" }),
            center: { rotateY: 0, opacity: 1 },
            exit: (d: number) => ({ rotateY: d * -70, opacity: 0, transformOrigin: d > 0 ? "100% 50%" : "0% 50%" }),
          }}
          initial={reduce ? false : "enter"}
          animate="center"
          exit={reduce ? undefined : "exit"}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          drag={pages.length > perView ? "x" : false}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.25}
          onDragEnd={(_, info) => {
            if (info.offset.x < -60) go(1);
            if (info.offset.x > 60) go(-1);
          }}
        >
          {shown.map((page, i) => {
            const pageNo = start + i + 1;
            const sizes = rowSizes(page.length);
            const rows: MangaPanel[][] = [];
            let k = 0;
            // Alternate which panel in a pair is wide, so no two rows look the same.
            sizes.forEach((size, r) => {
              rows.push(
                page.slice(k, k + size).map((p, j) => ({ ...p, grow: size === 2 && j === r % 2 ? 1.25 : 1 })),
              );
              k += size;
            });
            return (
              <section
                key={pageNo}
                aria-label={`Page ${pageNo}`}
                className="relative flex min-w-0 flex-col border-[3px] border-black bg-white shadow-[6px_6px_0_#000]"
                style={
                  perView === 2
                    ? { boxShadow: i === 0 ? "inset -18px 0 24px -18px rgba(0,0,0,.45), 6px 6px 0 #000" : "inset 18px 0 24px -18px rgba(0,0,0,.45), 6px 6px 0 #000" }
                    : undefined
                }
              >
                <MangaPanels rows={rows} rowHeight={pictures ? 400 : 320} />
                <p className="pb-2 text-center font-mono text-[11px] font-bold text-black">— {pageNo} —</p>
              </section>
            );
          })}
        </motion.div>
      </AnimatePresence>

      {pages.length > perView && (
        <nav className="mt-3 flex items-center justify-center gap-4 text-sm font-black" aria-label="Manga pages">
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={start === 0}
            className="border-2 border-black bg-white px-3 py-1 text-black shadow-[3px_3px_0_#000] disabled:opacity-30"
          >
            ◀ Prev
          </button>
          <span aria-live="polite" className="tabular-nums">
            {perView === 2 && shown.length === 2 ? `${start + 1}–${start + 2}` : start + 1} / {pages.length}
          </span>
          <button
            type="button"
            onClick={() => go(1)}
            disabled={start + perView >= pages.length}
            className="border-2 border-black bg-white px-3 py-1 text-black shadow-[3px_3px_0_#000] disabled:opacity-30"
          >
            Next ▶
          </button>
        </nav>
      )}
    </div>
  );
}
