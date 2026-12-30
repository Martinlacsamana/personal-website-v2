import { beat, PHASES } from "@/components/scene/phases";
import { Arrow } from "@/components/ui/Icon";
import { Media } from "@/components/ui/Media";
import { OutLink } from "@/components/ui/OutLink";
import { Section } from "@/components/ui/Section";
import { Stack } from "@/components/ui/Stack";
import { sections } from "@/content/intro";
import { projects, type Project, type ProjectLink } from "@/content/projects";
import { Expandable } from "./Expandable";

const GALLERY_LIMIT = 8;
const LINK_LABEL: Record<ProjectLink["kind"], string> = { code: "Code", demo: "Watch demo", website: "Visit site" };

function Links({ project }: { project: Project }) {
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

function Card({ project }: { project: Project }) {
  const wide = project.featured;
  return (
    <article data-reveal className={`group grid content-start gap-6 ${wide ? "md:grid-cols-[1.4fr_1fr] md:items-center md:gap-10" : ""}`}>
      <Media image={project.image} cover={project.cover} href={project.links[0]?.href}
        sizes={wide ? "(min-width: 768px) 45vw, 100vw" : "(min-width: 768px) 35vw, 100vw"}
        className={wide ? "aspect-[16/10]" : "aspect-[16/10] md:aspect-[3/2]"} />
      <div className="space-y-3">
        <h3 className={wide ? "title" : "text-lead font-[450] leading-tight tracking-tight"}>{project.title}</h3>
        <Expandable paragraphs={[project.description]} />
        <Stack items={project.stack} />
        <Links project={project} />
      </div>
    </article>
  );
}

export function Projects() {
  if (!projects.length) return null;
  const gallery = projects.slice(0, GALLERY_LIMIT);
  const featured = gallery.filter((p) => p.featured);
  const rest = gallery.filter((p) => !p.featured);
  const more = projects.slice(GALLERY_LIMIT);
  return (
    <Section id="projects" {...sections.projects} {...beat(PHASES.cutoff)}>
      <div className="space-y-14 md:space-y-20">
        {featured.map((p) => <Card key={p.id} project={p} />)}
        <ul className="grid gap-x-10 gap-y-14 md:grid-cols-2 md:gap-y-20 md:pb-24">
          {rest.map((p) => <li key={p.id} className="md:even:translate-y-24"><Card project={p} /></li>)}
        </ul>
        {more.length > 0 && (
          <ul className="border-t border-line">
            {more.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 border-b border-line py-4">
                <div><h3 className="font-medium">{p.title}</h3><Stack items={p.stack} /></div>
                <Links project={p} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Section>
  );
}
