import { photoHosts } from "./site";
import type { Photo, RichText } from "./types";

export const about = {
  title: "About Me",
  description: "Behind the computer, who am I? On leading with love, family roots, and the mission behind the work.",
  heading: ["Behind the Computer", "who am I?"],
  intro: [
    "I am authentically myself — overtly ",
    { text: "ambitious", em: "strong" },
    ", partly ",
    { text: "sarcastic", em: "italic" },
    ", and perpetually ",
    { text: "caffeinated", em: "underline" },
    ".",
  ] satisfies RichText,
  bridge: "Most importantly…",
  love: {
    heading: ["I lead with ", { text: "love", em: "accent" }, "."] satisfies RichText,
    examples: [
      { lead: "Complimenting a dope earring", text: "that my barista is wearing." },
      { lead: "Buying a matching smiski", text: "for my coworker because she mentioned wanting one before." },
      {
        lead: "Offering to hold the door",
        text: "for a person who is still 30 feet away and awkwardly holding eye contact because it’s too late to go back now.",
      },
    ],
  },
  why: {
    heading: "My why",
    lead: "Life is beautiful because it’s impermanent. It’s fragile and fleeting — and love is how we weave color into our daily lives through the work we do, the attitude we manifest, and the smiles we share.",
    body: [
      [
        "Love fuels everything I do. My goal is simple: to leave the world better than I found it — for those I love, and for the family I hope to raise. And I believe ",
        { text: "software can spark change far beyond what I could ever do alone.", em: "strong" },
      ],
    ] satisfies RichText[],
  },
  roots: {
    heading: ["It stems from my ", { text: "roots…", em: "italic" }] satisfies RichText,
    body: [
      ["I’m the youngest of two older brothers and the son of immigrant parents who paved the way for me to grow and thrive. Each of them faced hardship, yet met life’s toughest moments with purpose."],
      [
        "They’ve taught me many things — but what stayed with me most is ambition rooted in kindness. Love your family. Love your friends. Love what you do. ",
        { text: "And when you feel lost, lead with love.", em: "accent" },
        " Let it guide you through hard work, passion, and pain. Above all, be the kind of person younger Martin would look up to.",
      ],
    ] satisfies RichText[],
    photo: {
      src: `${photoHosts.assets}/CIMG1948.JPG`,
      alt: "Family journey: a family lying together on the sand by the ocean",
      width: 2304,
      height: 1728,
    } satisfies Photo,
  },
  mission: {
    quote: "My mission became clear: observe my role models, face the unknown, and make a difference where I can.",
    photo: {
      src: `${photoHosts.company}/Background.png`,
      alt: "Watching my brothers: a young child looks on while two older brothers play baseball in the yard",
      width: 2256,
      height: 1496,
    } satisfies Photo,
  },
};
