import type { ExternalLink, WorkImage } from "./types";

export type Video = {
  /** A YouTube link, or any other video page when `embed` is off. */
  url: string;
  /** Play a YouTube video inside the tile. It loads only when the visitor presses play. */
  embed?: boolean;
  /** Link text. Defaults to "Watch video". */
  label?: string;
};

export type Accomplishment = {
  /** Unique, stable name for this entry. Other sections can link to it. */
  id: string;
  /** A word or two above the title, such as "Teaching", "Sports", or "Off the clock". */
  kind: string;
  title: string;
  text?: string;
  /** Figures set large, such as "114k" or "84,000+". The first one leads. */
  stats?: { value: string; label: string }[];
  /** Photos and artwork fill the tile behind the text. Screenshots sit above it. Also the poster for a video. */
  image?: WorkImage;
  video?: Video;
  link?: ExternalLink;
  /** Takes two columns on wide screens. */
  featured?: boolean;
  /** Sets a lighter, personal moment in the serif. */
  aside?: boolean;
};

/** In display order. Only `id`, `kind`, and `title` are required, and the mosaic fits any number of entries. */
export const accomplishments: Accomplishment[] = [
  {
    id: "grok-bot-101",
    kind: "Teaching",
    title: "I got to lead a Grok Bot 101 session",
    stats: [
      { value: "114k", label: "views on YouTube" },
      { value: "3k", label: "live viewers" },
    ],
    video: { url: "https://www.youtube.com/watch?v=8xXhE25vJZY", label: "Watch on YouTube" },
    featured: true,
  },
  {
    id: "meals",
    kind: "Giving back",
    title: "Helping feed people in need",
    text: "With Superlative Secret Society, we raised over $70,000 through an art auction and smaller initiatives.",
    stats: [{ value: "84,000+", label: "meals" }],
  },
  {
    id: "jarvis",
    kind: "Side build",
    title: "My own Jarvis",
    text: "A personal AI assistant I can talk to over the phone. It remembers things in Postgres.",
    image: { src: "/images/jarvis.webp", alt: "Glowing sound wave in blue and amber light", width: 1152, height: 864, kind: "artwork" },
    link: { label: "Code", href: "https://github.com/Martinlacsamana/my-assistant" },
  },
  {
    id: "community",
    kind: "Community",
    title: "Leading a community through the NFT boom",
    text: "Together we reached over $9 million in secondary sales.",
    stats: [{ value: "5,000+", label: "NFT holders" }],
  },
  {
    id: "patent-analyzer",
    kind: "Side build",
    title: "Making patent research a little easier",
    text: "Patent Analyzer (P.AI) helps medical professionals and researchers find insights and explore documents.",
    image: { src: "/images/patent-analyzer.webp", alt: "Patent Analyzer upload screen", width: 1050, height: 660, kind: "screenshot" },
    video: { url: "https://www.youtube.com/watch?v=6zexBGYYj_w", label: "Watch demo" },
  },
];
