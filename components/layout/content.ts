export type SocialLink = {
  label: string;
  href: string;
  icon: string;
  iconAlt: string;
};

export const LOGO = { src: "/mar-logo.png", alt: "Mar logo" };

export const TRACK = {
  title: "Rich Girl",
  artist: "Hall & Oates",
  src: "/song.mp3",
  cover: "/songCover.jpeg",
  coverAlt: "Rich Girl album cover",
};

const ICON_HOST = "https://personal-website-company-images.s3.us-west-1.amazonaws.com";
const GITHUB_URL = "https://github.com/Martinlacsamana";
const EMAIL_URL = "mailto:martinlacsamana.dev@gmail.com";

export const menuLinks: SocialLink[] = [
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/martin-lacsamana/",
    icon: `${ICON_HOST}/icons8-linkedin-48+(1).png`,
    iconAlt: "LinkedInIcon",
  },
  {
    label: "Github",
    href: GITHUB_URL,
    icon: `${ICON_HOST}/icons8-github-50.png`,
    iconAlt: "Github icon",
  },
  {
    label: "Gmail",
    href: EMAIL_URL,
    icon: `${ICON_HOST}/icons8-gmail-48.png`,
    iconAlt: "Gmail Icon",
  },
];

/** Link attributes that open web pages in a new tab and leave email links alone. */
export function linkTarget(href: string) {
  return href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" };
}
