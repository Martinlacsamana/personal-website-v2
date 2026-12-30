import type { Accomplishment, Highlight } from "@/content/accomplishments";

/** The title with its figure, when the figure reads straight into it. */
export function fullTitle(h: Highlight) {
  const lead = h.stats?.length === 1 && !h.stats[0].label ? h.stats[0].value : null;
  return lead ? `${lead} ${h.title}` : h.title;
}

/** Large cards give their other highlights real weight too. */
export const featured = (card: Accomplishment) => card.size === "large" && card.highlights.length > 1;

/** Whether phones tuck this highlight's details away in the viewer. */
export const tucked = (card: Accomplishment, i: number) => i > 0 && !featured(card) && !!(card.highlights[i].text || card.highlights[i].points?.length);

export const hasMore = (card: Accomplishment) => card.highlights.some((h) => h.more);
export const hasTucked = (card: Accomplishment) => !!card.quote || card.highlights.some((_, i) => tucked(card, i));
