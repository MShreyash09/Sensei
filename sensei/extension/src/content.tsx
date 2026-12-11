import { createRoot } from "react-dom/client";

import { useVoice } from "@/components/voice";
import { App, type Command } from "./app";
import css from "./content.css?inline";

const FONTS =
  "https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@800&family=Playfair+Display:ital,wght@0,600;0,800;1,600&family=Caveat:wght@500;700&family=Inter:wght@400;600;800&display=swap";

// Sensei's settings store saves to localStorage, which here is the host site's: keep it in memory instead.
useVoice.persist.setOptions({ storage: { getItem: () => null, setItem() {}, removeItem() {} } });

/**
 * Tailwind's sheet adapted to a shadow root: :root rules move to :host, rem becomes px (the host page may resize
 * rem), and @property rules go to the document, because browsers ignore them inside shadow roots.
 */
function forShadow(sheet: string) {
  return sheet.replace(/:root\b/g, ":host").replace(/(\d*\.?\d+)rem\b/g, (_, n) => `${parseFloat(n) * 16}px`);
}

if (!document.getElementById("sensei-root")) {
  const host = document.createElement("div");
  host.id = "sensei-root";
  host.style.cssText = "all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;";
  const shadow = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = forShadow(css);
  const mount = document.createElement("div");
  shadow.append(style, mount);
  document.documentElement.append(host);

  // Fonts and @property only work when declared on the document.
  const global = document.createElement("style");
  global.textContent = (css.match(/@property[^{]+\{[^}]*\}/g) ?? []).join("\n");
  const fonts = Object.assign(document.createElement("link"), { rel: "stylesheet", href: FONTS });
  document.head.append(global, fonts);

  let listener: (c: Command) => void = () => {};
  chrome.runtime.onMessage.addListener((c: Command) => listener(c));
  createRoot(mount).render(<App onCommand={(cb) => (listener = cb)} />);
}
