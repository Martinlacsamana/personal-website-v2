import type { Accomplishment, CardImage, Highlight, Prose } from "@/content/accomplishments";

/** Large cards give their other stories more weight. */
export const featured = (card: Accomplishment) => card.size === "large" && card.highlights.length > 1;

/** Splits copy into plain runs and the figures marked with double asterisks. */
export const runs = (text: Prose) => text.split(/\*\*(.+?)\*\*/).map((run, i) => ({ text: run, figure: i % 2 === 1 }));

/** The same copy without its marks. */
export const plain = (text: Prose) => runs(text).map((r) => r.text).join("");

/**
 * What the page shows of a secondary story: its teaser, plus the first point on large cards.
 * Everything else, and the card's quote, waits in the viewer.
 */
export const brief = (card: Accomplishment, h: Highlight) => ({ teaser: h.teaser, point: featured(card) ? h.points?.[0] : undefined });

export function inViewer(card: Accomplishment, i: number) {
  const h = card.highlights[i];
  if (h.more) return true;
  if (i === 0) return false;
  const shown = brief(card, h);
  return !!(h.text || h.image || h.video || (h.points?.length ?? 0) > (shown.point ? 1 : 0));
}

export const hasMore = (card: Accomplishment) => !!card.quote || card.highlights.some((_, i) => inViewer(card, i));

export const imagesOf = (h: Highlight): CardImage[] => [h.image, h.image?.inset, ...(h.more?.images ?? [])].filter((i) => !!i);
