/** How many panels a manga page holds at most. A two-page spread holds twice that. */
export const PER_PAGE = 6;

/**
 * Splits panels into manga pages of 4-6. While streaming, pages fill up to 6 in order, so panels that
 * have already arrived never move; once the answer is complete, the pages are balanced (8 → 4 + 4, not 6 + 2).
 */
export function paginate<T>(panels: T[], streaming: boolean): T[][] {
  const count = Math.ceil(panels.length / PER_PAGE);
  const pages: T[][] = [];
  let start = 0;
  for (let p = 0; p < count; p++) {
    const size = streaming
      ? PER_PAGE
      : Math.floor(panels.length / count) + (p < panels.length % count ? 1 : 0);
    pages.push(panels.slice(start, start + size));
    start += size;
  }
  return pages;
}

/** Panels per row for a page of n panels: varied, like a real page, never more than 2 side by side. */
export function rowSizes(n: number): number[] {
  const templates: Record<number, number[]> = { 1: [1], 2: [2], 3: [1, 2], 4: [2, 2], 5: [2, 1, 2], 6: [2, 2, 2] };
  return templates[n] ?? [];
}

/**
 * Empty slots to draw after the panels that have arrived, while the answer streams: enough to show the
 * usual 8 panels from the start (so the layout doesn't grow under the reader), then one "more coming" slot
 * until the 12-panel cap. None once the answer is complete.
 */
export function placeholders(arrived: number, streaming: boolean): number {
  if (!streaming || arrived >= 12) return 0;
  return arrived < 8 ? 8 - arrived : 1;
}
