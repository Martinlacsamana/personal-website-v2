import type { Accomplishment, CardImage, Highlight } from "@/content/accomplishments";

/** The title with its figure, when the figure reads straight into it. */
export function fullTitle(h: Highlight) {
  const lead = h.stats?.length === 1 && !h.stats[0].label ? h.stats[0].value : null;
  return lead ? `${lead} ${h.title}` : h.title;
}

/** Large cards give their other highlights more weight. */
export const featured = (card: Accomplishment) => card.size === "large" && card.highlights.length > 1;

/**
 * The page shows each secondary highlight as a title and its first figure.
 * Everything else about it, and the card's quote, waits in the viewer.
 */
export const inViewer = (h: Highlight, i: number) =>
  !!h.more || (i > 0 && !!(h.text || h.points?.length || h.image || h.video || (h.stats?.length ?? 0) > 1));

export const hasMore = (card: Accomplishment) => !!card.quote || card.highlights.some(inViewer);

export const imagesOf = (h: Highlight): CardImage[] => [h.image, h.image?.inset, ...(h.more?.images ?? [])].filter((i) => !!i);
