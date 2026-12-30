import { experience } from "@/content/experience";
import { sections } from "@/content/intro";
import { projects } from "@/content/projects";
import { writing } from "@/content/writing";

export type NavItem = { id: string; label: string };

/** Home sections that have content, in page order. */
export const homeSections: NavItem[] = (
  [
    ["experience", experience.length],
    ["projects", projects.length],
    ["writing", writing.length],
  ] as const
)
  .filter(([, count]) => count > 0)
  .map(([id]) => ({ id, label: sections[id].nav }));
