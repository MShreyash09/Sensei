import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Renderer } from "@openuidev/react-lang";
import { ThemeProvider } from "@openuidev/intelligent-ui-library";

import { Avatar, type AvatarStyle } from "@/components/avatar";
import { SOURCE_EVENT } from "@/components/kami/manga-panel";
import { Scene, useSky } from "@/components/themes/creative";
import { useVoice } from "@/components/voice";
import { library } from "@/lib/library";
import { Buddy, type Mood } from "./buddy";
import { extractPage, passageElements } from "./extract";

export type Mode = "ask" | "manga" | "journal";
export type Command = { type: "toggle" } | { type: "run"; mode: Mode; question?: string };

type View = {
  mode: Mode;
  /** Full-screen canvas for a whole-page chapter, a side sheet for a question. */
  canvas: boolean;
  question: string;
  text: string;
  streaming: boolean;
  error: string;
};

const CHARACTERS: { id: AvatarStyle; name: string }[] = [
  { id: "anime", name: "Sensei" },
  { id: "professional", name: "Mentor" },
  { id: "creative", name: "Traveller" },
];

const store = chrome.storage.local;

/** Sensei on any page: a small character who reads the page with you and redraws it as manga or a journal. */
export function App({ onCommand }: { onCommand: (cb: (c: Command) => void) => void }) {
  const reduce = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [character, setCharacter] = useState<AvatarStyle>("anime");
  const [menu, setMenu] = useState(false);
  const [question, setQuestion] = useState("");
  const [selection, setSelection] = useState("");
  const [view, setView] = useState<View | null>(null);
  const [hidden, setHidden] = useState(false); // the canvas is folded away while the reader looks at a source
  const [mood, setMood] = useState<Mood>("idle");
  const [flash, setFlash] = useState<string | null>(null);
  const [pos, setPos] = useState({ right: 24, bottom: 16 });
  const port = useRef<chrome.runtime.Port | null>(null);
  const looks = useVoice((s) => s.looks);
  const speaking = useVoice((s) => s.speakingId !== "");
  const sky = useSky();
  const theme = useVoice((s) => s.avatar);

  useEffect(() => {
    store.get(["visible", "character", "pos"]).then((s) => {
      if (s.visible === false) setVisible(false);
      if (s.character) setCharacter(s.character as AvatarStyle);
      if (s.pos) setPos(s.pos as typeof pos);
    });
  }, []);

  const run = (mode: Mode, q = "", canvas = mode !== "ask") => {
    const page = extractPage();
    port.current?.disconnect();
    setMenu(false);
    setHidden(false);
    setVisible(true);
    if (!page.passages.length) {
      setView({ mode, canvas, question: q, text: "", streaming: false, error: "I couldn't find readable text on this page." });
      return;
    }
    // Answers render in the look that fits: the chosen character for a question, manga or journal otherwise.
    useVoice.setState({ avatar: mode === "ask" ? character : mode === "manga" ? "anime" : "creative" });
    setMood("thinking");
    if (canvas) {
      ink(mode === "manga");
      setFlash(mode === "manga" ? "BOOM!" : "✒");
    }
    setView({ mode, canvas, question: q, text: "", streaming: true, error: "" });
    const p = chrome.runtime.connect({ name: "sensei" });
    port.current = p;
    p.onMessage.addListener((m: { chunk?: string; done?: boolean; error?: string }) => {
      if (m.chunk) setView((v) => v && { ...v, text: v.text + m.chunk });
      if (m.done || m.error) {
        setView((v) => v && { ...v, streaming: false, error: m.error ?? "" });
        setMood(m.error ? "idle" : "happy");
        setTimeout(() => setMood("idle"), 900);
        p.disconnect();
      }
    });
    p.postMessage({ mode, question: q, character, page });
  };

  const close = () => {
    port.current?.disconnect();
    setView(null);
    setMood("idle");
    ink(false);
  };

  // Commands from the toolbar button, shortcuts and the right-click menu.
  const runRef = useRef(run);
  useEffect(() => {
    runRef.current = run;
  });
  useEffect(() => {
    onCommand((c) => {
      if (c.type === "toggle") {
        setVisible((v) => {
          store.set({ visible: !v });
          return !v;
        });
      } else runRef.current(c.mode, c.question ?? "");
    });
  }, [onCommand]);

  // A panel's "Show on page": fold the canvas away and point at the passage it came from.
  useEffect(() => {
    const show = (e: Event) => {
      const el = passageElements.get((e as CustomEvent<string>).detail) as HTMLElement | undefined;
      if (!el) return;
      setHidden(true);
      ink(false);
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      el.animate(
        [
          { outline: "4px solid #ff3d7f", backgroundColor: "#fff3a0", outlineOffset: "4px" },
          { outline: "4px solid transparent", backgroundColor: "transparent", outlineOffset: "4px" },
        ],
        { duration: 2600, easing: "ease-in" },
      );
    };
    window.addEventListener(SOURCE_EVENT, show);
    return () => window.removeEventListener(SOURCE_EVENT, show);
  }, [reduce]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (menu) setMenu(false);
      else if (view && !hidden) close();
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  });

  // Drag the buddy anywhere; a click without moving opens the menu.
  const drag = useRef<{ x: number; y: number; right: number; bottom: number; moved: boolean } | null>(null);
  const buddyEvents = {
    onPointerDown: (e: React.PointerEvent) => {
      (e.target as Element).setPointerCapture(e.pointerId);
      drag.current = { x: e.clientX, y: e.clientY, ...pos, moved: false };
    },
    onPointerMove: (e: React.PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
      if (d.moved)
        setPos({
          right: clamp(d.right - dx, 0, innerWidth - 80),
          bottom: clamp(d.bottom - dy, 0, innerHeight - 140),
        });
    },
    onPointerUp: () => {
      const d = drag.current;
      drag.current = null;
      if (d?.moved) store.set({ pos });
      else if (view && hidden) setHidden(false);
      else {
        setSelection(getSelection()?.toString().trim().slice(0, 400) ?? "");
        setMenu((m) => !m);
      }
    },
  };

  const ask = () => {
    const q = question.trim();
    if (!q && !selection) return;
    run("ask", selection ? `${q || "Explain this"}: "${selection}"` : q, view?.canvas ?? false);
    setQuestion("");
  };

  if (!visible) return null;
  const paper = theme === "creative" ? "#fbf5e6" : "#fff";

  return (
    <div style={{ fontFamily: "Inter, system-ui, sans-serif", color: "#111" }}>
      {/* The reading canvas over the page */}
      <AnimatePresence>
        {view && !hidden && (
          <motion.div
            key="canvas"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={view.canvas ? "fixed inset-0" : "pointer-events-none fixed inset-0"}
            style={view.canvas ? { background: "rgb(0 0 0 / .55)", backgroundImage: "radial-gradient(#0006 1px, transparent 1.4px)", backgroundSize: "6px 6px" } : undefined}
            onClick={(e) => e.target === e.currentTarget && close()}
          >
            {view.canvas && theme === "creative" && <Scene sky={sky} />}
            <motion.section
              role="dialog"
              aria-label={view.mode === "ask" ? "Sensei's answer" : `This page as ${view.mode}`}
              initial={reduce ? false : view.canvas ? { y: 60, rotateX: 12, opacity: 0 } : { x: 80, opacity: 0 }}
              animate={{ y: 0, x: 0, rotateX: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 160, damping: 22, delay: view.canvas && !reduce ? 0.45 : 0 }}
              data-theme-style={theme}
              data-sky={sky}
              className="pointer-events-auto fixed flex flex-col overflow-hidden rounded-md border-[3px] border-black shadow-[8px_8px_0_#000]"
              style={
                {
                  background: paper,
                  containerType: "inline-size",
                  ...(view.canvas
                    ? { inset: "24px", maxWidth: 1260, marginInline: "auto" }
                    : { top: 16, right: 16, bottom: 16, width: "min(480px, calc(100vw - 32px))" }),
                } as CSSProperties
              }
            >
              <header className="flex items-center gap-3 border-b-[3px] border-black px-4 py-2" style={{ background: theme === "creative" ? "#efe2c4" : "#ffe14d" }}>
                <Avatar variant={character} look={looks[character]} speaking={false} size={32} />
                <p className="min-w-0 flex-1 truncate text-sm font-black uppercase tracking-wide">
                  {view.mode === "ask" ? view.question : `${document.title} · as ${view.mode}`}
                </p>
                {view.streaming && <span className="text-xs font-bold">Sensei is drawing…</span>}
                <button type="button" onClick={close} aria-label="Close" className="border-2 border-black bg-white px-2 text-lg font-black leading-tight shadow-[2px_2px_0_#000]">
                  ✕
                </button>
              </header>
              <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
                <div className="mx-auto" style={{ maxWidth: 820 }}>
                  {view.error ? (
                    <p className="border-2 border-black bg-white p-4 font-bold">{view.error}</p>
                  ) : !view.text ? (
                    <p className="p-8 text-center font-bold">Reading the page…</p>
                  ) : (
                    <ThemeProvider mode="light">
                      <Renderer
                        library={library}
                        response={view.text}
                        isStreaming={view.streaming}
                        onAction={(e) => {
                          const q = e.humanFriendlyMessage || String(e.params?.message ?? "");
                          if (e.type === "continue_conversation" && q) run("ask", q, view.canvas);
                        }}
                      />
                    </ThemeProvider>
                  )}
                </div>
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

      {/* The page-to-manga ink flash */}
      <AnimatePresence>
        {flash && (
          <motion.div
            key="flash"
            className="pointer-events-none fixed inset-0 grid place-items-center"
            style={{ background: "repeating-conic-gradient(from 0deg at 50% 50%, #000 0deg 1.2deg, #fff 1.2deg 7deg)" }}
            initial={{ opacity: 0, scale: 1.3 }}
            animate={{ opacity: [0, 1, 1, 0], scale: [1.3, 1, 1, 1.05] }}
            transition={{ duration: reduce ? 0.2 : 0.75, times: [0, 0.15, 0.7, 1] }}
            onAnimationComplete={() => setFlash(null)}
          >
            <span
              className="bg-white px-8 py-2 font-black"
              style={{ fontFamily: "'Shippori Mincho', serif", fontSize: 96, WebkitTextStroke: "3px #000", color: "#fff", textShadow: "6px 6px 0 #000", paintOrder: "stroke fill" }}
            >
              {flash}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* The buddy and its menu */}
      <div className="fixed flex flex-col items-end gap-2" style={{ right: pos.right, bottom: pos.bottom }}>
        <AnimatePresence>
          {menu && (
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="w-72 rounded-2xl border-[3px] border-black bg-white p-3 shadow-[5px_5px_0_#000]"
            >
              <p className="text-sm font-black">
                {CHARACTERS.find((c) => c.id === character)?.name}: what shall we read?
              </p>
              {selection && (
                <p className="mt-2 line-clamp-2 border-l-4 border-[#ff3d7f] bg-[#fff3f7] px-2 py-1 text-xs">“{selection}”</p>
              )}
              <form
                className="mt-2 flex gap-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  ask();
                }}
              >
                <input
                  autoFocus
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder={selection ? "Ask about the selection…" : "Ask about this page…"}
                  aria-label="Ask Sensei about this page"
                  className="min-w-0 flex-1 rounded-lg border-2 border-black px-2 py-1 text-sm outline-none focus:border-[#ff3d7f]"
                />
                <button type="submit" className="rounded-lg border-2 border-black bg-black px-2 text-sm font-bold text-white">
                  Ask
                </button>
              </form>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => run("manga")} className="rounded-lg border-2 border-black bg-[#ffe14d] px-2 py-2 text-sm font-black shadow-[3px_3px_0_#000] active:translate-y-0.5">
                  漫画 Manga this page
                </button>
                <button type="button" onClick={() => run("journal")} className="rounded-lg border-2 border-black bg-[#efe2c4] px-2 py-2 text-sm font-black shadow-[3px_3px_0_#000] active:translate-y-0.5">
                  ✒ Journal this page
                </button>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <div className="flex gap-1" role="radiogroup" aria-label="Character">
                  {CHARACTERS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={character === c.id}
                      aria-label={c.name}
                      title={c.name}
                      onClick={() => {
                        setCharacter(c.id);
                        store.set({ character: c.id });
                      }}
                      className={`rounded-full border-2 ${character === c.id ? "border-[#ff3d7f]" : "border-transparent"}`}
                    >
                      <Avatar variant={c.id} look={looks[c.id]} speaking={false} size={30} />
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setVisible(false);
                    store.set({ visible: false });
                  }}
                  className="text-xs underline"
                >
                  Hide (Alt+Shift+S)
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {view && hidden && (
          <p className="rounded-full border-2 border-black bg-[#ffe14d] px-3 py-1 text-xs font-black shadow-[2px_2px_0_#000]">Tap me to go back</p>
        )}
        <button
          type="button"
          aria-label={`${CHARACTERS.find((c) => c.id === character)?.name}: open menu`}
          aria-expanded={menu}
          className="cursor-grab touch-none select-none active:cursor-grabbing"
          {...buddyEvents}
        >
          <Buddy variant={character} look={looks[character]} mood={mood} talk={speaking} />
        </button>
      </div>
    </div>
  );
}

const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi);

/** Drains the page's colour while it turns into manga; the extension's own layer sits outside body, unaffected. */
function ink(on: boolean) {
  document.body.style.transition = "filter .7s ease";
  document.body.style.filter = on ? "grayscale(1) contrast(1.2)" : "";
}
