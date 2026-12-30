import type { Accomplishment, Highlight } from "@/content/accomplishments";
import type { Piece } from "./mosaic";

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

/** Rough size of a card in pixels, used to plan the desktop mosaic. */
export function estimate(card: Accomplishment): Piece {
  const [lead, ...rest] = card.highlights;
  const lines = (text: string | undefined, width: number, per = 7.2) => (text ? Math.ceil((text.length * per) / Math.max(120, width)) : 0);
  const body = (h: Highlight, width: number, big: boolean) => {
    const inner = width - (h.image ? (big ? 170 : 70) : 0);
    const stats = h.stats?.length ? (big ? 90 + (h.stats.length > 1 ? 70 : 0) : 40) : 0;
    const copy = 36 + lines(h.title, inner, big ? 12 : 8.5) * (big ? 28 : 21) + stats + lines(h.text, inner) * 21 + (h.points ?? []).reduce((n, p) => n + lines(p, inner) * 22, 0);
    return Math.max(copy, big && h.image ? 180 : 0);
  };
  const head = (h: Highlight, width: number) => {
    const large = card.size === "large";
    const over = large && h.image?.kind === "photo" && !!h.stats?.length;
    const title = lines(h.title, width, large ? 13 : 11) * (large ? 32 : 27);
    const figure = h.stats?.length ? (large ? 130 : 80) : 0;
    const copy = 50 + lines(h.text, width) * 22 + (h.link ? 36 : 0) + (h.video && !h.title.includes(h.video.title) ? 22 : 0) + (h.points?.length ?? 0) * 22;
    if (!h.image) return copy + title + figure + 30;
    if (h.image.kind === "screenshot") return 40 + Math.min(width * (h.image.height / h.image.width), large ? 380 : 200) + copy + title + figure;
    if (over) return Math.max(320, width * 0.5) + copy;
    return Math.min(190, Math.max(144, width * 0.38)) + copy + title + figure + 10;
  };
  const big = featured(card);
  const foot = (hasMore(card) ? 50 : 0) + (card.quote ? 100 : 0);
  return {
    size: card.size,
    min: big ? 690 : card.size === "large" ? 440 : card.size === "medium" ? 370 : 340,
    height: (w) => {
      if (!lead) return 200;
      const inner = w - 56;
      if (big) return Math.max(head(lead, w * 0.45 - 56) + 60, 60 + foot + rest.reduce((n, h) => n + body(h, w * 0.55 - 60, true) + 20, 0));
      if (card.size === "small" && lead.image && w >= 480) return Math.max(230, head({ ...lead, image: undefined }, w * 0.58 - 56));
      const two = w >= 544 && rest.length > 1;
      const entries = two ? Math.max(...rest.map((h) => body(h, inner / 2, false))) : rest.reduce((n, h) => n + body(h, inner, false), 0);
      return head(lead, inner) + entries + foot;
    },
  };
}
