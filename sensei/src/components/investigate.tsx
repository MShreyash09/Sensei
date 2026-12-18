"use client";
import { useState, useRef, useEffect } from "react";
import type { Review } from "@/lib/investigate";
import styles from "./investigate.module.css";
export function Investigate({ text }: { text: string }) {
  const [open, toggle] = useState(false),
    [claim, edit] = useState(text.slice(0, 240)),
    [states, set] = useState<Record<string, string>>({}),
    [result, show] = useState<Review>(),
    [error, fail] = useState(""),
    [busy, start] = useState(false),
    [tab, pick] = useState("Web");
  const job = useRef<AbortController | null>(null);
  useEffect(() => () => job.current?.abort(), []);
  async function run() {
    const abort = (job.current = new AbortController());
    start(true);
    fail("");
    show(undefined);
    set({});
    pick("Web");
    try {
      const res = await fetch("/api/investigate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ claim }),
        signal: abort.signal,
      });
      if (!res.ok || !res.body)
        throw Error((await res.text()).slice(0, 200) || "Research unavailable");
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "",
        complete = false;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const lines = (buffer + value).split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          const d = JSON.parse(line);
          if (d.error) throw Error(d.error);
          if (d.result) {
            show(d.result);
            complete = true;
          } else set((old) => ({ ...old, [d.lane]: d.state }));
        }
      }
      if (!complete) throw Error("Research interrupted.");
    } catch (e) {
      if (!abort.signal.aborted)
        fail(e instanceof Error ? e.message : "Research unavailable");
    } finally {
      start(false);
    }
  }
  return (
    <section className={styles.desk}>
      <button
        className={styles.head}
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        Investigate this claim <span>MONID　{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className={styles.body}>
          <textarea
            aria-label="Lesson claim"
            disabled={busy}
            maxLength={240}
            value={claim}
            onChange={(e) => {
              edit(e.target.value);
              show(undefined);
              set({});
              fail("");
            }}
          />
          {!result && (
            <>
              <p>
                Send this claim to Monid for web, Reddit and YouTube searches.
                OpenUI compares the web excerpts. Avoid private details.
              </p>
              <button
                disabled={claim.trim().length < 5}
                onClick={() => (busy ? job.current?.abort() : run())}
              >
                {busy ? "Cancel research" : "Check evidence →"}
              </button>
            </>
          )}
          {Object.keys(states).length > 0 && (
            <div className={styles.tabs} aria-live="polite">
              {["Web", "Reddit", "YouTube"].map((name) => (
                <button
                  key={name}
                  disabled={!result}
                  aria-pressed={tab === name}
                  onClick={() => pick(name)}
                >
                  {name}
                  <small>{states[name] || "Waiting"}</small>
                </button>
              ))}
            </div>
          )}
          {busy && states.OpenUI && <p>OpenUI · Comparing web evidence…</p>}
          {error && <p role="alert">{error}</p>}
          {result && (
            <>
              <article>
                <small>AI REVIEW · WEB EVIDENCE</small>
                <h3>{result.assessment}</h3>
                {result.summary}
              </article>
              <h4>
                {tab === "Web"
                  ? "Evidence cited in the review"
                  : tab === "Reddit"
                    ? "Community perspectives"
                    : "Video descriptions"}
              </h4>
              {result.sources.some((s) => s.kind === tab)
                ? result.sources.map((s, i) =>
                    s.kind === tab &&
                    (tab !== "Web" || result.citations.includes(i)) ? (
                      <details key={s.url}>
                        <summary>{s.title}</summary>
                        <p>{s.excerpt}</p>
                        <a
                          target="_blank"
                          rel="noopener noreferrer"
                          href={s.url}
                        >
                          Open {new URL(s.url).hostname} ↗
                        </a>
                      </details>
                    ) : null,
                  )
                : "No results available."}
            </>
          )}
        </div>
      )}
    </section>
  );
}
