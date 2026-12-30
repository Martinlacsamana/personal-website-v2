import type { ExternalLink, WorkImage } from "./types";

export type Video = {
  /** A YouTube link, or any other video page when `embed` is off. */
  url: string;
  /** Play a YouTube video inside the tile. It loads only when the visitor presses play. */
  embed?: boolean;
  /** Link text. Defaults to "Watch video". */
  label?: string;
};

/** Drawn, gently animated artwork for a category. */
export type Motif = "audience" | "court" | "table" | "constellation" | "traces" | "bloom" | "laurel" | "frames" | "home" | "stage" | "mic";

export type Accomplishment = {
  /** Unique, stable name for this entry. Other sections can link to it. */
  id: string;
  /** A word or two above the title, such as "Teaching", "Tennis", or "Off the clock". */
  kind: string;
  title: string;
  text?: string;
  /** Figures set large, such as "114k" or "84,000+". The first one leads. */
  stats?: { value: string; label: string }[];
  /** An award set prominently beside the figures. */
  honor?: { title: string; detail?: string };
  /** Photos and artwork fill the tile behind the text. Screenshots sit above it. Also the poster for a video. */
  image?: WorkImage;
  /** Drawn artwork, used when there is no `image`. Also stands in as a video poster. */
  motif?: Motif;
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
    motif: "audience",
    video: { url: "https://www.youtube.com/watch?v=8xXhE25vJZY", label: "Watch on YouTube" },
    featured: true,
  },
  {
    id: "meals",
    kind: "Giving back",
    title: "Helping feed people in need",
    text: "With Superlative Secret Society, we raised over $70,000 through an art auction and smaller initiatives.",
    stats: [{ value: "84,000+", label: "meals" }],
    motif: "table",
  },
  {
    id: "tennis",
    kind: "Tennis",
    title: "Three-time Gloucester County singles champion",
    text: "I finished high school with 69 wins. My favorite moments were the ones with my teammates.",
    stats: [{ value: "3x", label: "county titles" }],
    honor: { title: "Player of the Year", detail: "South Jersey Times, 2021" },
    motif: "court",
    link: { label: "NJ.com", href: "https://www.nj.com/highschoolsports/2021/06/south-jersey-times-boys-tennis-postseason-honors-2021.html" },
    featured: true,
  },
  {
    id: "research",
    kind: "Research",
    title: "Co-author on the Ataraxis Breast RISK validation paper",
    text: "Published in Diagnostics in 2026. We checked that the AI test gives consistent results across operators and labs.",
    motif: "traces",
    link: { label: "Read the paper", href: "https://doi.org/10.3390/diagnostics16071023" },
  },
  {
    id: "dance-and-video",
    kind: "Dance & entertainment",
    title: "From the sixth-grade stage to music videos",
    text: "I danced to “Uptown Funk” with a group at my sixth-grade talent show. As a teenager I kept going, editing music videos for my YouTube channel, like “That’s What I Like Spain Edition.”",
    motif: "stage",
    video: { url: "https://www.youtube.com/watch?v=7ib-naTfFR0", embed: true, label: "Watch on YouTube" },
    featured: true,
  },
  {
    id: "family-helpers",
    kind: "Family",
    title: "Grok Bot helpers for my parents",
    text: "One gathers real estate listings and drafts client emails for my mom. The other builds stock research spreadsheets for my dad.",
    motif: "home",
    link: { label: "The story", href: "https://x.com/martinlacsamana/status/2108050804137656624" },
  },
  {
    id: "shaq-gives-back",
    kind: "Giving back",
    title: "Community work on Shaq Gives Back",
    text: "I helped bring people together for the drop, which raised funds for the Shaquille O’Neal Foundation.",
    stats: [{ value: "$2M", label: "raised" }],
    motif: "bloom",
    link: { label: "Bleacher Report", href: "https://bleacherreport.com/articles/10022322-shaquille-oneal-raises-2m-for-his-foundation-with-sale-of-nft-collection" },
  },
  {
    id: "starting-chapter",
    kind: "Podcast",
    title: "My podcast, The Starting Chapter",
    text: "I started it in 2019, at 15, to give kids a platform to share their stories. I ran it, mixed it myself, and posted it on Instagram.",
    motif: "mic",
    link: { label: "Watch the teaser", href: "https://www.linkedin.com/posts/martin-lacsamana_thecomeupteam2019-whatsyourstory-happyhustling-activity-6515748395083190272-tcxa" },
  },
  {
    id: "hack-nyc",
    kind: "Events",
    title: "Co-hosting the Real-Time Video Agents Hack NYC",
    text: "A day of builders in New York putting real-time video agents to work.",
    motif: "frames",
    link: { label: "The event", href: "https://luma.com/vastnyc" },
  },
  {
    id: "nebius-award",
    kind: "Recognition",
    title: "1st in biotech at the Nebius AI Discovery Awards",
    text: "The Ataraxis AI team took first place in biotechnology at the inaugural awards in 2025.",
    motif: "laurel",
    link: { label: "Announcement", href: "https://nebius.com/newsroom/nebius-accelerates-next-generation-of-healthcare-and-life-sciences-innovation-with-inaugural-ai-discovery-awards" },
  },
  {
    id: "community",
    kind: "Community",
    title: "Leading a community through the NFT boom",
    text: "Together we reached over $9 million in secondary sales.",
    stats: [{ value: "5,000+", label: "NFT holders" }],
    motif: "constellation",
  },
  {
    id: "jarvis",
    kind: "Side build",
    title: "My own Jarvis",
    text: "A personal AI assistant I can talk to over the phone. It remembers things in Postgres.",
    image: { src: "/images/jarvis.webp", alt: "Glowing sound wave in blue and amber light", width: 1152, height: 864, kind: "artwork" },
    link: { label: "Code", href: "https://github.com/Martinlacsamana/my-assistant" },
  },
];
