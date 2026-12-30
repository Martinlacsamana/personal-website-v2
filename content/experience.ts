import type { WorkImage } from "./types";

/** A year (2024) or a month ("2026-08"). */
export type Period = number | `${number}-${number}`;

export type Role = {
  title: string;
  start: Period;
  /** Leave out for a current role. */
  end?: Period;
  /** One standout result from this role. */
  highlight?: Highlight;
};

export type Highlight = {
  text: string;
  /** Figures worth setting large, for example { value: "3k", label: "live viewers" }. */
  stats?: { value: string; label: string }[];
};

type Company = {
  /** Stable anchor for links to this entry. */
  id: string;
  company: string;
  summary: string[];
  stack?: string[];
  image?: WorkImage;
  href?: string;
  /** Shown in place of a link, for example "Under construction". */
  status?: string;
};

/** One title at a company, or several (`roles`, oldest first) grouped under one summary. */
export type Experience = Company & ((Role & { roles?: never }) | { roles: [Role, ...Role[]]; title?: never; start?: never; end?: never; highlight?: never });

/** Oldest first, so the career climbs with the flight. */
export const experience: Experience[] = [
  {
    id: "superlative",
    company: "Superlative Secret Society",
    title: "Partnership & Development Lead",
    start: 2021,
    end: 2022,
    summary: [
      "At the forefront of the NFT boom, I led a community of over 5,000 NFT holders, deeply immersed in blockchain technology and Web3 innovations. By streamlining communication between cross-functional teams, we achieved over $9 million in secondary sales. Through an auction involving our art and passionate collectors, we raised over $70,000 (including smaller initiatives) to provide 84,000+ meals to those in need globally.",
      "This client-facing role introduced me to the transformative power of technology and inspired my journey into using it to hopefully create a positive impact in everyday life.",
    ],
    image: { src: "/images/superlative.webp", alt: "Colorful illustration of characters from the Superlative Secret Society collection", width: 1400, height: 788, kind: "artwork" },
    href: "https://opensea.io/collection/superlativesecretsociety",
  },
  {
    id: "elavize",
    company: "Elavize",
    title: "Founding Engineer",
    start: 2023,
    end: 2024,
    summary: [
      "Led end-to-end development of a platform that streamlined the job application process, helping candidates navigate from initial application to final offer. The platform included secure authentication, AI-tooling integrations, and a dynamic kanban board for tracking applications.",
    ],
    stack: ["Next.js", "Node/Express", "MongoDB", "AWS", "Google Cloud"],
    image: { src: "/images/elavize.webp", alt: "Elavize homepage with a board of job applications", width: 1600, height: 870, kind: "screenshot" },
    status: "Website under construction",
  },
  {
    id: "metaverse-hq",
    company: "Metaverse HQ",
    title: "Backend Engineer",
    start: 2024,
    end: 2025,
    summary: [
      "At the #1 Rewards Platform in the Metaverse, I helped shape the future of Web3 engagement by building systems that made the platform more secure and enjoyable for our community of 700K+ users. From enhancing security to optimizing performance, every line of code was written with our users' experience in mind.",
    ],
    stack: ["Django", "PostgreSQL", "Docker", "Google Cloud"],
    image: { src: "/images/metaverse-hq.webp", alt: "Metaverse HQ whitelist page for KOR Protocol", width: 1600, height: 1135, kind: "screenshot" },
    href: "https://app.mvhq.io/",
  },
  {
    id: "ataraxis",
    company: "Ataraxis AI",
    title: "Founding Platform Engineer",
    start: 2025,
    end: 2026,
    summary: [
      "Leading platform and integrations to bring our AI models into the hands of clinicians, working to enhance cancer care for millions of patients. Hoping to build a better tomorrow with precision oncology at scale.",
    ],
    image: { src: "/images/ataraxis.webp", alt: "Ataraxis AI homepage about AI-powered precision medicine", width: 900, height: 700, kind: "screenshot" },
    href: "https://www.ataraxis.ai/",
  },
  {
    id: "cursor",
    company: "Cursor",
    title: "Field Engineer",
    start: "2026-07",
    end: "2026-08",
    summary: ["Acquired by SpaceXAI for $60B."],
    image: { src: "/images/cursor.webp", alt: "The Cursor logo over a painted landscape", width: 1600, height: 900, kind: "artwork" },
    href: "https://cursor.com",
  },
  {
    id: "spacex",
    company: "SpaceX Super Intelligence",
    roles: [
      {
        title: "Field Engineer",
        start: "2026-08",
        end: "2026-11",
        highlight: {
          text: "Led a Grok Bot 101 session.",
          stats: [
            { value: "3k", label: "live viewers" },
            { value: "114k", label: "views on YouTube" },
          ],
        },
      },
      { title: "Field Engineer II", start: "2026-11" },
    ],
    summary: ["Enabling teams to move faster and more reliably with AI."],
    image: { src: "/images/spacex-launch.webp", alt: "Long exposure of a launch arcing over the ocean at twilight", width: 1280, height: 720, kind: "artwork", focus: "45% 50%" },
  },
];
