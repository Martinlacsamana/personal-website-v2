import { experience } from "@/content/experience";
import { anchors, navLabels } from "@/content/intro";
import { accomplishments } from "@/content/accomplishments";
import { writing } from "@/content/writing";

export type NavItem = { id: string; label: string };

/** Home sections that have content, in page order. */
export const homeSections: NavItem[] = (
  [
    ["experience", experience.length],
    ["accomplishments", accomplishments.length],
    ["writing", writing.length],
  ] as const
)
  .filter(([, count]) => count > 0)
  .map(([id]) => ({ id: anchors[id], label: navLabels[id] }));
