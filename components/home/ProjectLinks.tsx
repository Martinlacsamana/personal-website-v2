import { Arrow } from "@/components/ui/Icon";
import { OutLink } from "@/components/ui/OutLink";
import type { Project, ProjectLink } from "@/content/projects";

const LINK_LABEL: Record<ProjectLink["kind"], string> = { code: "Code", demo: "Watch demo", website: "Visit site" };

export function ProjectLinks({ project }: { project: Project }) {
  return (
    <ul className="flex flex-wrap gap-x-6">
      {project.links.map((l) => (
        <li key={l.href}>
          <OutLink href={l.href} className="link text-small">
            <span className="link-text">{LINK_LABEL[l.kind]}</span>
            <span className="sr-only">: {project.title}</span>
            <Arrow dir="out" />
          </OutLink>
        </li>
      ))}
    </ul>
  );
}
