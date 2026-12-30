import { brandRgb } from "@/styles/tokens";

/** Target of the hero's scroll arrow. */
export const INTRO_ID = "background-intro";

export type LoveCard = {
  emoji: string;
  highlight: string;
  text: string;
  glowRgb: string;
  highlightClassName: string;
  borderClassName: string;
  tintClassName: string;
};

export const loveCards: LoveCard[] = [
  {
    emoji: "✨",
    highlight: "Complimenting a dope earring",
    text: "that my barista is wearing.",
    glowRgb: brandRgb.cyan,
    highlightClassName: "text-cyan-400",
    borderClassName: "border-cyan-500/20",
    tintClassName: "from-cyan-500/10",
  },
  {
    emoji: "🎁",
    highlight: "Buying a matching smiski",
    text: "for my coworker because she mentioned wanting one before.",
    glowRgb: brandRgb.pink,
    highlightClassName: "text-fuchsia-400",
    borderClassName: "border-fuchsia-500/20",
    tintClassName: "from-fuchsia-500/10",
  },
  {
    emoji: "🚪",
    highlight: "Offering to hold the door",
    text: "for a person who is still 30 feet away and awkwardly holding eye contact because it's too late to go back now.",
    glowRgb: brandRgb.purple,
    highlightClassName: "text-violet-400",
    borderClassName: "border-violet-500/20",
    tintClassName: "from-violet-500/10",
  },
];

export type Photo = {
  src: string;
  alt: string;
};

export const familyPhoto: Photo = {
  src: "https://personal-website-random-assets.s3.us-west-1.amazonaws.com/CIMG1948.JPG",
  alt: "Family journey",
};

export const childhoodPhoto: Photo = {
  src: "https://personal-website-company-images.s3.us-west-1.amazonaws.com/Background.png",
  alt: "Watching my brothers",
};
