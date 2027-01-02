import type { RichText } from "./types";

export type Transmission = {
  speaker?: string;
  text: string;
  /** The prompt character shown before the line. */
  prompt: ">" | "?";
};

export const transmission: { command: string; lines: Transmission[] } = {
  command: "npm install childhood",
  lines: [
    { prompt: ">", speaker: "Dad", text: "Don’t be afraid of the unknown." },
    { prompt: ">", speaker: "Mom", text: "Be kind to the world." },
    { prompt: "?", speaker: "Brothers", text: "Try not to f*ck up." },
    { prompt: ">", speaker: "Brothers", text: "We love you." },
    { prompt: ">", text: "… love you too." },
  ],
};

export const impact = {
  lead: "Leveraged technology to raise",
  figure: "85,000 meals",
  tail: "for people in need.",
  action: "See how it happened",
  /** `id` of the entry in accomplishments.ts that this links to. */
  accomplishmentId: "meals",
};

export const sections: Record<"experience" | "accomplishments" | "writing" | "technologies", { title: string; subtitle?: RichText }> = {
  experience: {
    title: "Work experience",
    subtitle: ["Striving to develop ", { text: "impactful", em: "strong" }, " tech."],
  },
  accomplishments: {
    title: "A look into my life",
    subtitle: ["A few stories from along the way: tennis courts, a sixth-grade talent show, and some teaching and research."],
  },
  writing: { title: "Writing" },
  technologies: { title: "Technologies used" },
};

export const technologies: { group: string; items: string[] }[] = [
  { group: "Languages", items: ["TypeScript", "Python", "Java", "Go"] },
  { group: "Frameworks", items: ["Next.js", "Node.js", "Django"] },
  { group: "Infrastructure", items: ["AWS", "Docker", "Firebase", "MongoDB"] },
  { group: "Tools", items: ["Postman", "Linear"] },
];

/** Labels in the navigation. */
export const navLabels = { experience: "Experience", accomplishments: "My life", writing: "Writing" };

/** Where each section sits in a link, as in `/#my-life`. */
export const anchors = { experience: "experience", accomplishments: "my-life", writing: "writing" };
