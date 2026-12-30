import { experience } from "./experience";
import type { ExternalLink, Photo } from "./types";

/** Personal photos stay in the original storage buckets. */
export const photoHosts = {
  company: "https://personal-website-company-images.s3.us-west-1.amazonaws.com",
  assets: "https://personal-website-random-assets.s3.us-west-1.amazonaws.com",
};

const name = "Martin Lacsamana";
const current = experience.findLast((job) => job.end === undefined);
/** Follows the current role in experience.ts. Shown in the hero, titles, and link previews. */
const role = current ? `${current.title} @ ${current.company}` : "";
const email = "martinlacsamana.dev@gmail.com";

export const site = {
  name,
  role,
  email,
  url: "https://martinlacsamana.com",
  title: role ? `${name} | ${role}` : name,
  description: `${[name, role].filter(Boolean).join(", ")}. Work experience, projects, and background.`,
  themeColor: "#06080e",
  intro: "Introducing",
  portrait: {
    src: `${photoHosts.company}/MartinAvatarNoBackground.png`,
    alt: `Illustrated portrait of ${name}`,
    width: 640,
    height: 800,
  } satisfies Photo,
  portraitCaption: "(AI-generated)",
  links: [
    { label: "LinkedIn", href: "https://www.linkedin.com/in/martin-lacsamana/" },
    { label: "GitHub", href: "https://github.com/Martinlacsamana" },
    { label: "Email", href: `mailto:${email}` },
  ] satisfies ExternalLink[],
  track: {
    title: "Rich Girl",
    artist: "Hall & Oates",
    src: "/song.mp3",
    cover: "/images/song-cover.webp",
  },
  tagline: "Built using Next.js & TypeScript. No templates were harmed in the making.",
};
