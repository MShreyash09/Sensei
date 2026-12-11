/// <reference types="vite/client" />
import type { Command } from "./app";

/** The Sensei server, set at build time: SENSEI_API=https://your-app.example npm run build:ext */
declare const __SENSEI_API__: string;

const send = (tabId: number | undefined, c: Command) => tabId && chrome.tabs.sendMessage(tabId, c).catch(() => {});

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: "ask", title: "Ask Sensei about “%s”", contexts: ["selection"] });
  chrome.contextMenus.create({ id: "manga", title: "Turn this page into manga", contexts: ["page"] });
  chrome.contextMenus.create({ id: "journal", title: "Turn this page into a journal", contexts: ["page"] });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const mode = info.menuItemId as "ask" | "manga" | "journal";
  send(tab?.id, { type: "run", mode, question: mode === "ask" ? `Explain this: "${info.selectionText ?? ""}"` : "" });
});

chrome.action.onClicked.addListener((tab) => send(tab.id, { type: "toggle" }));

chrome.commands.onCommand.addListener((command, tab) => {
  if (command === "toggle-sensei") send(tab?.id, { type: "toggle" });
  if (command === "manga-page") send(tab?.id, { type: "run", mode: "manga" });
});

// Streams an answer to the page. Requests go from here, not the page, so the site's CORS and CSP don't apply.
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== "sensei") return;
  const abort = new AbortController();
  port.onDisconnect.addListener(() => abort.abort());
  port.onMessage.addListener(async (body) => {
    try {
      const res = await fetch(`${__SENSEI_API__}/api/page`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
        signal: abort.signal,
      });
      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => null);
        port.postMessage({ error: err?.error?.message ?? `Sensei's server answered ${res.status}.` });
        return;
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        port.postMessage({ chunk: value });
      }
      port.postMessage({ done: true });
    } catch (e) {
      if (!abort.signal.aborted) port.postMessage({ error: `Couldn't reach Sensei: ${(e as Error).message}` });
    }
  });
});
