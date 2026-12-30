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
  figure: "84,000 meals",
  tail: "for children in need.",
  action: "Learn how",
  /** `id` of the role in experience.ts that this links to. */
  experienceId: "superlative",
};

export const sections: Record<"experience" | "accomplishments" | "writing" | "technologies", { title: string; subtitle?: RichText }> = {
  experience: {
    title: "Work experience",
    subtitle: ["Striving to develop ", { text: "impactful", em: "strong" }, " tech."],
  },
  accomplishments: {
    title: "Accomplishments",
    subtitle: ["A few things I’ve done, ", { text: "on and off the clock", em: "strong" }, "."],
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
export const navLabels = { experience: "Experience", accomplishments: "Accomplishments", writing: "Writing" };
