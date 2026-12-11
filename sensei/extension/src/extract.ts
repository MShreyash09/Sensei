/** What Sensei reads from the page: numbered passages (kept for jumping back to them) and the page's own pictures. */
export type PageData = {
  title: string;
  url: string;
  passages: { id: string; text: string }[];
  images: { url: string; alt: string }[];
};

// Where a run of text belongs: the nearest of these around it. div and section catch sites built without <p>.
const BLOCK = "h1,h2,h3,h4,h5,h6,p,li,pre,blockquote,figcaption,td,th,dt,dd,div,section";
const SKIP =
  "nav,footer,aside,header,form,button,script,style,noscript,svg,[role=navigation],[role=banner],[role=contentinfo],[role=dialog],[aria-hidden=true],#sensei-root";
const MAX_CHARS = 24_000;

/** Passage id → its element, for the panels' "Show on page" buttons. */
export const passageElements = new Map<string, Element>();

/** The article or main region holding the most text; the body when none holds a real amount. */
function contentRoot(): HTMLElement {
  const regions = [...document.querySelectorAll<HTMLElement>("article,main,[role=main]")];
  const best = regions.sort((a, b) => b.innerText.length - a.innerText.length)[0];
  return best && best.innerText.length > 600 ? best : document.body;
}

/**
 * Reads the main content of the page: every visible run of text, grouped by the block it sits in, in page order.
 * ponytail: open shadow roots and iframes aren't read; walk them too if a site keeps its text there.
 */
export function extractPage(): PageData {
  const root = contentRoot();
  const blocks = new Map<Element, string[]>();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.nodeValue?.trim();
    const parent = node.parentElement;
    if (!text || !parent || parent.closest(SKIP)) continue;
    const block = parent.closest(BLOCK) ?? root;
    blocks.set(block, [...(blocks.get(block) ?? []), node.nodeValue!]);
  }

  passageElements.clear();
  const passages: PageData["passages"] = [];
  let used = 0;
  for (const [el, parts] of blocks) {
    const text = parts.join("").replace(/\s+/g, " ").trim();
    const heading = /^H\d$/.test(el.tagName);
    if (text.length < (heading ? 3 : 40) || !el.checkVisibility()) continue;
    const clipped = text.slice(0, 900);
    if (used + clipped.length > MAX_CHARS) break;
    used += clipped.length;
    const id = "p" + (passages.length + 1);
    passageElements.set(id, el);
    passages.push({ id, text: heading ? `## ${clipped}` : clipped });
  }

  const images = [...root.querySelectorAll("img")]
    .filter((img) => img.naturalWidth >= 200 && img.naturalHeight >= 120 && !img.closest(SKIP))
    .map((img) => ({ url: img.currentSrc || img.src, alt: img.alt.slice(0, 120) }))
    .filter((i) => i.url.startsWith("https://"))
    .slice(0, 12);
  return { title: document.title, url: location.href, passages, images };
}
