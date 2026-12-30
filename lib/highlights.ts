import type { Accomplishment, CardImage, Highlight } from "@/content/accomplishments";

/** The title with its figure, when the figure reads straight into it. */
export function fullTitle(h: Highlight) {
  const lead = h.stats?.length === 1 && !h.stats[0].label ? h.stats[0].value : null;
  return lead ? `${lead} ${h.title}` : h.title;
}

/** Large cards give their other highlights more weight. */
export const featured = (card: Accomplishment) => card.size === "large" && card.highlights.length > 1;

/**
 * What the page shows of a secondary highlight: its title and first figure, plus a second figure
 * and the first point on large cards. Everything else, and the card's quote, waits in the viewer.
 */
export const brief = (card: Accomplishment, h: Highlight) => {
  const big = featured(card);
  return { stats: h.stats?.slice(0, big ? 2 : 1) ?? [], point: big ? h.points?.[0] : undefined };
};

export function inViewer(card: Accomplishment, i: number) {
  const h = card.highlights[i];
  if (h.more) return true;
  if (i === 0) return false;
  const shown = brief(card, h);
  return !!(h.text || h.image || h.video || (h.points?.length ?? 0) > (shown.point ? 1 : 0) || (h.stats?.length ?? 0) > shown.stats.length);
}

export const hasMore = (card: Accomplishment) => !!card.quote || card.highlights.some((_, i) => inViewer(card, i));

export const imagesOf = (h: Highlight): CardImage[] => [h.image, h.image?.inset, ...(h.more?.images ?? [])].filter((i) => !!i);
