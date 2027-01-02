import type { ExternalLink, Photo } from "./types";

/** Personal photos stay in the original storage buckets. */
export const photoHosts = {
  company: "https://personal-website-company-images.s3.us-west-1.amazonaws.com",
  assets: "https://personal-website-random-assets.s3.us-west-1.amazonaws.com",
};

const name = "Martin Lacsamana";
/** Shown in the hero, page titles, and link previews. */
const role = "Field Engineer II @ SpaceX";
const email = "martinlacsamana@gmail.com";

export const site = {
  name,
  role,
  email,
  url: "https://www.martinlacsamana.com",
  title: role ? `${name} | ${role}` : name,
  description: `${[name, role].filter(Boolean).join(", ")}. Work experience, a look into my life, and background.`,
  themeColor: "#06080e",
  intro: "Introducing",
  /** Opens the contact block at the end of the home page. */
  invite: "Say hello",
  portrait: {
    src: `${photoHosts.company}/MartinAvatarNoBackground.png`,
    alt: `Portrait of ${name}`,
    width: 640,
    height: 800,
  } satisfies Photo,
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
  credit: "Earth and sky imagery courtesy of NASA.",
  tagline: "Built using Next.js & TypeScript. No templates were harmed in the making.",
};
