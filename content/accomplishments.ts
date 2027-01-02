import type { CardSize, Sketch } from "../lib/mosaic";
import { photoHosts } from "./site";
import type { ExternalLink, RichText, WorkImage } from "./types";

export type CardImage = WorkImage & {
  /** Photographer or source. */
  credit?: string;
  /** The subject is cut out on a transparent background, so it can stand in open sky. */
  cutout?: boolean;
  /**
   * For the photo at the head of a large card: the part that must stay in frame and clear of the title,
   * as [left, top, right, bottom] in percent of the photo. The frame grows taller where it needs to.
   */
  keep?: [left: number, top: number, right: number, bottom: number];
  /** A second, smaller picture shown with this one. */
  inset?: CardImage;
};

/** A small bar chart, such as counts per year. */
export type Chart = { title: string; bars: [label: string, value: number][] };

/** Copy for a story. Wrap a figure in double asterisks, as in "**12** pieces", to give it a gentle emphasis. */
export type Prose = string;

/** One story inside a card. */
export type Highlight = {
  /** Optional anchor, so other sections can link straight to this highlight. */
  id?: string;
  title: string;
  text?: Prose;
  /** For a secondary story: a short line the card shows under its title. The viewer holds `text`. */
  teaser?: Prose;
  /** Short extra facts, listed under the text. */
  points?: Prose[];
  /** Photos and artwork fill their frame. Screenshots and clippings sit inset on a lit stage. */
  image?: CardImage;
  /** On a card's first highlight, a publication's heading set in live type where the picture would go. */
  paper?: { journal: string; title: string; authors: RichText };
  /** A YouTube link plays on the page. `title` is the clip's own name. */
  video?: { url: string; title: string };
  /** Label it with an action, such as "Read the article". */
  link?: ExternalLink;
  /** Extra detail, kept in the viewer behind the card's button. */
  more?: { text?: Prose; points?: Prose[]; chart?: Chart; images?: CardImage[] };
};

/** One themed card in the mosaic. */
export type Accomplishment = {
  /** Unique, stable name for this card. */
  id: string;
  /** The theme, such as "Tennis" or "Community". */
  theme: string;
  /** How much it mattered: "large", "medium", or "small". */
  size: CardSize;
  /** The first highlight leads the card and the rest show as short lines. Move a highlight between cards to regroup. */
  highlights: Highlight[];
  /** A line in your own words, set in the serif. */
  quote?: string;
  /** Shows one video highlight as an open stage, with its `image` standing over the words. */
  stage?: boolean;
  /** Text of the button that opens the viewer. Defaults to "More of the story". */
  moreLabel?: string;
  /** Sets the card's title in the serif, for a personal moment. */
  serif?: boolean;
};

const honors = "https://www.nj.com/highschoolsports/2021/06/south-jersey-times-boys-tennis-postseason-honors-2021.html";

/** In display order, on every screen. */
export const accomplishments: Accomplishment[] = [
  {
    id: "grok-bot-101",
    theme: "Teaching",
    size: "large",
    stage: true,
    highlights: [
      {
        title: "Hosting Grok Bot 101",
        text: "I got to lead an intro session on Grok Bot. **3k** people tuned in live, and the recording has **114k** views on YouTube.",
        image: {
          src: "/images/highlights/grok-bot-speaker-cutout.webp", alt: "Martin Lacsamana speaking into a microphone", width: 470, height: 512, kind: "photo", cutout: true, credit: "Cursor Workshops",
          inset: { src: "/images/highlights/grok-bot-team.webp", alt: "Three Grok Bot characters from the session’s Meet the team slide", width: 383, height: 451, kind: "artwork", cutout: true, credit: "Grok Bot / SpaceXAI" },
        },
        video: { url: "https://www.youtube.com/watch?v=8xXhE25vJZY", title: "Grok Bot 101" },
      },
    ],
  },
  {
    id: "tennis",
    moreLabel: "More from the court",
    theme: "Tennis",
    size: "large",
    quote: "If you ask me my favorite moments, it would have to be every single time I was with my teammates.",
    highlights: [
      {
        title: "My junior tennis days",
        text: "In June 2016 I reached **#1** in USTA’s New Jersey District for Boys 14 singles, and held that spot through the end of the year.",
        image: { src: "/images/highlights/tennis-childhood.webp", alt: "Martin as a young kid hitting a two-handed backhand on a tennis court", width: 1275, height: 979, kind: "photo", keep: [20, 7, 98, 74] },
        link: { label: "See the ranking", href: "https://tennislink.usta.com/Tournaments/Rankings/RankingListsPrint.aspx?id=1761074&e=1&sortby=rank" },
        more: {
          text: "Here’s the 2016 year-end list for USTA’s New Jersey District, Boys 14 singles, where I finished **#1**.",
          images: [{ src: "/images/highlights/tennis-ranking.webp", alt: "USTA Boys 14 New Jersey District ranking with Martin Lacsamana at number 1", width: 722, height: 221, kind: "screenshot", credit: "2016 final ranking, USTA TennisLink" }],
        },
      },
      {
        title: "High school tennis",
        teaser: "The South Jersey Times named me its 2021 **Player of the Year**.",
        text: "The South Jersey Times named me its 2021 Player of the Year. A couple more notes from those seasons:",
        points: ["Won the Gloucester County singles title three times (2018, 2019, 2021)", "Went **69–11** over my high school career"],
        image: { src: "/images/highlights/tennis-trophy.webp", alt: "Holding the 2019 county singles trophy", width: 440, height: 660, kind: "photo", focus: "50% 20%", credit: "Joe Warner / For NJ Advance Media" },
        link: { label: "Read the article", href: honors },
        more: {
          images: [{ src: "/images/highlights/tennis-2021.webp", alt: "Hitting a forehand in the 2021 county final", width: 1100, height: 696, kind: "photo", focus: "75% 20%", credit: "Al Amrhein / For NJ Advance Media" }, { src: "/images/highlights/tennis-clipping.webp", alt: "Newspaper clipping naming Martin the 2021 South Jersey Times Player of the Year", width: 1000, height: 383, kind: "screenshot", credit: "Matt Cosentino / NJ.com" }],
        },
      },
      {
        title: "My USTA tournament years",
        teaser: "From 2012 to 2020 I played **118** tournaments and finished **172–164**.",
        text: "Between 2012 and 2020 I played **336** matches across **118** USTA tournaments. I finished with a **172–164** record.",
        link: { label: "See my USTA record", href: "https://tennislink.usta.com/tournaments/rankings/rankinghome.aspx?Usta=2010182715&page=PlayerRecordInTournament" },
        more: {
          text: "That breaks down to **146–135** in singles and **26–29** in doubles.",
          chart: { title: "Matches I played each year", bars: [["2012", 11], ["2013", 11], ["2014", 15], ["2015", 58], ["2016", 67], ["2017", 24], ["2018", 49], ["2019", 72], ["2020", 29]] },
        },
      },
    ],
  },
  {
    id: "community",
    moreLabel: "More about these projects",
    theme: "Community",
    size: "medium",
    highlights: [
      {
        id: "meals",
        title: "Turning art into meals",
        text: "With Superlative Secret Society, we raised over **$70,000** through an art auction and smaller initiatives, which provided **85,000+** meals for people in need.",
        image: { src: "/images/superlative.webp", alt: "Colorful illustration of characters from the Superlative Secret Society collection", width: 1400, height: 788, kind: "artwork", credit: "Superlative Secret Society" },
        link: { label: "See the post", href: "https://x.com/ShareTheMealorg/status/1494246111938326529" },
        more: { text: "This is the thank-you ShareTheMeal posted for the Superlative Secret Society community.", images: [{ src: "/images/highlights/meals-post.webp", alt: "ShareTheMeal post thanking Superlative Secret Society for 85,000+ meals shared", width: 900, height: 365, kind: "screenshot", credit: "ShareTheMeal, UN World Food Programme, February 2022" }] },
      },
      {
        title: "Shaq Gives Back",
        teaser: "Helped with a drop that raised **$2M**",
        text: "I led community engagement for this event. The drop raised **$2M** for the Shaquille O’Neal Foundation.",
        image: { src: `${photoHosts.company}/ShaqGivesBack.avif`, alt: "Illustrated portrait of Shaquille O’Neal from the Shaq Gives Back collection", width: 1000, height: 1000, kind: "artwork", focus: "50% 20%", credit: "Shaq Gives Back / Notables" },
        link: { label: "Read the article", href: "https://bleacherreport.com/articles/10022322-shaquille-oneal-raises-2m-for-his-foundation-with-sale-of-nft-collection" },
      },
      {
        title: "Through the NFT boom",
        teaser: "Led a community of **5,000+** holders",
        text: "During the NFT boom I led a community of **5,000+** NFT holders. Along the way, we passed **$9 million** in secondary sales.",
        more: { images: [{ src: "/images/highlights/holders-post.webp", alt: "Post celebrating 5,555 unique holders", width: 900, height: 322, kind: "screenshot", credit: "My post on X, October 2021" }] },
      },
    ],
  },
  {
    id: "entrepreneurship",
    moreLabel: "Take a closer look",
    theme: "Entrepreneurship",
    size: "medium",
    highlights: [
      {
        title: "Selling streetwear with Tumalon",
        text: "I helped run this streetwear brand, which had **20K+** Instagram followers. We sold in school and online, and our designs spread awareness of climate change and the harm of CO2 emissions.",
        image: { src: "/images/highlights/tumalon-tee.webp", alt: "Tumalon wordmark printed on a burgundy shirt", width: 1280, height: 800, kind: "photo", focus: "50% 40%", credit: "Tumalon, video by Tyler Ajamian" },
        link: { label: "Watch behind the scenes", href: "https://x.com/tumalonusa/status/775006354897571840" },
        more: {
          text: "Here are some Tumalon shirts on the shelf. The video takes you behind the scenes.",
          images: [
            { src: "/images/highlights/tumalon-shelf.webp", alt: "Folded Tumalon shirts in three colors on a wire shelf", width: 1100, height: 447, kind: "photo", credit: "Tumalon, video by Tyler Ajamian" },
          ],
        },
      },
      {
        title: "My podcast, The Starting Chapter",
        teaser: "A place for kids to share their stories",
        text: "I was 15 when I started The Starting Chapter in 2019. I wanted to give kids a platform to share their stories. I ran the show, mixed it myself, and posted it on Instagram.",
        image: { src: "/images/highlights/podcast-teaser.webp", alt: "Announcing The Starting Chapter podcast on camera in 2019", width: 1100, height: 580, kind: "photo", focus: "42% 15%" },
        link: { label: "Watch the teaser", href: "https://www.linkedin.com/posts/martin-lacsamana_thecomeupteam2019-whatsyourstory-happyhustling-activity-6515748395083190272-tcxa" },
        more: {
          text: "As I put it in the teaser, “If you’re 15 or 60, it’s still your beginning chapter.”",
          images: [{ src: "/images/highlights/podcast-logo.webp", alt: "The Starting Chapter logo", width: 900, height: 275, kind: "screenshot" }],
        },
      },
    ],
  },
  {
    id: "research",
    moreLabel: "Read a bit more",
    theme: "AI research",
    size: "medium",
    highlights: [
      {
        title: "Pitching in on a research paper",
        text: "I co-authored the validation paper for Ataraxis Breast RISK, published in Diagnostics in 2026. We checked that the AI test gives consistent results across operators and labs.",
        paper: {
          journal: "Diagnostics",
          title: "Analytical Validation of Multimodal AI Test Predicting Breast Cancer Recurrence Risk",
          authors: ["Marc Dantone, ", { text: "Martin Lacsamana", em: "accent" }, ", Ken G. Zeng, and others"],
        },
        more: { text: "Here’s the top of the paper, with everyone who worked on it.", images: [{ src: "/images/highlights/risk-paper.webp", alt: "Title and author list of the paper Analytical Validation of Multimodal AI Test Predicting Breast Cancer Recurrence Risk", width: 1100, height: 336, kind: "screenshot", credit: "Dantone et al., CC BY 4.0" }] },
        link: { label: "Read the paper", href: "https://doi.org/10.3390/diagnostics16071023" },
      },
      {
        title: "Nebius AI Discovery Awards",
        teaser: "**1st** in biotech with my team",
        text: "In 2025, the first year of the awards, our Ataraxis AI team took **1st** place in biotech.",
        more: { images: [{ src: "/images/highlights/nebius-award.webp", alt: "Nebius banner announcing the inaugural AI Discovery Awards", width: 900, height: 473, kind: "screenshot", credit: "Nebius" }] },
        link: { label: "Read the announcement", href: "https://nebius.com/newsroom/nebius-accelerates-next-generation-of-healthcare-and-life-sciences-innovation-with-inaugural-ai-discovery-awards" },
      },
    ],
  },
  {
    id: "dance-and-video",
    theme: "Dance & video",
    size: "small",
    highlights: [
      {
        title: "From the talent show to YouTube",
        text: "In sixth grade I danced to “Uptown Funk” with a group at our talent show. As a teenager I moved on to editing music videos for my YouTube channel.",
        image: { src: "/images/highlights/spain-video.webp", alt: "Smiling in a white cap on a sunny street in Spain", width: 1100, height: 619, kind: "photo", focus: "55% 35%" },
        video: { url: "https://www.youtube.com/watch?v=7ib-naTfFR0", title: "That’s What I Like Spain Edition" },
      },
    ],
  },
  {
    id: "family-helpers",
    theme: "Family",
    size: "small",
    serif: true,
    highlights: [
      {
        title: "My parents hired two Grok Bot interns",
        text: "I built one for each of them. Mom’s gathers real estate listings and drafts client emails, and Dad’s builds stock research spreadsheets.",
        link: { label: "Meet the interns", href: "https://x.com/martinlacsamana/status/2108050804137656624" },
      },
    ],
  },
];

/**
 * How the cards sit on desktop. Each line of `grid` is a row, and each letter stands for the card
 * named in `key`. Repeat a letter to widen a card or stretch it down, keeping reading order.
 * If you add, remove, or reorder cards without updating this, the cards flow in rows by themselves.
 */
export const desktopLayout: Sketch = {
  key: { T: "grok-bot-101", N: "tennis", C: "community", E: "entrepreneurship", R: "research", D: "dance-and-video", F: "family-helpers" },
  grid: [
    "T T T T T N N N N N N N",
    "C C C C E E E E E E E E",
    "C C C C R R R R R R R R",
    "D D D D D D D F F F F F",
  ],
};
