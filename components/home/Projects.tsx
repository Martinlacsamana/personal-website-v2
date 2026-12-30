import { beat, PHASES } from "@/components/scene/phases";
import { Section } from "@/components/ui/Section";
import { Stack } from "@/components/ui/Stack";
import { sections } from "@/content/intro";
import { projects } from "@/content/projects";
import { Gallery } from "./Gallery";
import { ProjectLinks } from "./ProjectLinks";
import { TechnologyList } from "./Technologies";

const GALLERY_LIMIT = 10;

export function Projects() {
  if (!projects.length) return null;
  const more = projects.slice(GALLERY_LIMIT);
  return (
    <Section id="projects" {...sections.projects} {...beat(PHASES.cutoff)}>
      <Gallery label="Projects" projects={projects.slice(0, GALLERY_LIMIT)} />
      {more.length > 0 && (
        <ul className="mt-12 border-t border-line">
          {more.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 border-b border-line py-4">
              <div className="max-w-[60ch]"><h3 className="font-medium">{p.title}</h3><p className="my-1 text-small text-ink-2">{p.description}</p><Stack items={p.stack} /></div>
              <ProjectLinks project={p} />
            </li>
          ))}
        </ul>
      )}
      <TechnologyList />
    </Section>
  );
}
