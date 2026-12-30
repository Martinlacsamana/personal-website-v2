import type { ExternalLink, WorkImage } from "./types";

export type Accomplishment = {
  /** Unique, stable name for this entry. */
  id: string;
  /** A word or two above the title, such as "Teaching" or "Giving back". */
  kind: string;
  title: string;
  text?: string;
  /** Figures set large. The first one leads. */
  stats?: { value: string; label: string }[];
  /** Artwork fills the tile behind the text. Screenshots sit above it. */
  image?: WorkImage;
  link?: ExternalLink;
  /** Spans two columns. */
  wide?: boolean;
  /** Sets a lighter, personal moment in the serif. */
  aside?: boolean;
};

/** In display order. Only `id`, `kind`, and `title` are required. */
export const accomplishments: Accomplishment[] = [
  {
    id: "grok-bot-101",
    kind: "Teaching",
    title: "Led a Grok Bot 101 session",
    stats: [
      { value: "114k", label: "views on YouTube" },
      { value: "3k", label: "live viewers" },
    ],
    wide: true,
  },
  {
    id: "meals",
    kind: "Giving back",
    title: "Helped feed people in need globally",
    text: "Over $70,000 through an art auction and smaller initiatives with Superlative Secret Society.",
    stats: [{ value: "84,000+", label: "meals" }],
  },
  {
    id: "jarvis",
    kind: "Side build",
    title: "Built my own Jarvis",
    text: "A phone-based personal AI assistant for natural speech-to-speech conversation, with Postgres-backed memory.",
    image: { src: "/images/jarvis.webp", alt: "Glowing sound wave in blue and amber light", width: 1152, height: 864, kind: "artwork" },
    link: { label: "Code", href: "https://github.com/Martinlacsamana/my-assistant" },
  },
  {
    id: "door",
    kind: "Off the clock",
    title: "Offering to hold the door",
    text: "for a person who is still 30 feet away and awkwardly holding eye contact because it’s too late to go back now.",
    link: { label: "More about me", href: "/background" },
    aside: true,
  },
  {
    id: "community",
    kind: "Community",
    title: "Led a community at the forefront of the NFT boom",
    text: "We achieved over $9 million in secondary sales.",
    stats: [{ value: "5,000+", label: "NFT holders" }],
  },
  {
    id: "patent-analyzer",
    kind: "Side build",
    title: "Lowered the barriers to patent research",
    text: "Patent Analyzer (P.AI) is an AI-driven platform for medical professionals and researchers, with quick insights and interactive document analysis.",
    image: { src: "/images/patent-lattice.webp", alt: "Strands of light woven into a lattice", width: 1152, height: 864, kind: "artwork" },
    link: { label: "Watch demo", href: "https://www.youtube.com/watch?v=6zexBGYYj_w" },
    wide: true,
  },
  {
    id: "smiski",
    kind: "Off the clock",
    title: "Buying a matching smiski",
    text: "for my coworker because she mentioned wanting one before.",
    aside: true,
  },
];
