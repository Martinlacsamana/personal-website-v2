import { useState } from "react";
import { Github, Globe, PlayCircle, type LucideIcon } from "lucide-react";
import type { Project, ProjectLinkType } from "./content";

const LINK_TYPES: Record<ProjectLinkType, { icon: LucideIcon; label: string }> = {
  github: { icon: Github, label: "Github" },
  demo: { icon: PlayCircle, label: "Demo" },
  website: { icon: Globe, label: "Website" },
};

function ProjectLink({ type, url }: Project["links"][number]) {
  const { icon: Icon, label } = LINK_TYPES[type];

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center text-sm text-panel-muted transition-colors hover:text-highlight-strong"
    >
      <Icon className="h-4 w-4 mr-1" />
      {label}
    </a>
  );
}

export default function ProjectCard({ project }: { project: Project }) {
  const [hovered, setHovered] = useState(false);

  return (
    <div onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} className="project-card flex flex-col h-full overflow-hidden rounded-xl border border-panel-border bg-panel text-foreground shadow transition-all duration-300 hover:border-highlight-strong">
      <div className="relative overflow-hidden aspect-video">
        <div
          className="w-full h-full bg-cover bg-center"
          style={{
            backgroundImage: `url(${project.image})`,
            transform: hovered ? "scale(1.05)" : "scale(1)",
            transition: "transform 0.5s ease",
          }}
        />
      </div>

      <div className="flex flex-col space-y-1.5 px-6 pt-6 pb-2">
        <div className="text-xl font-bold tracking-tight">{project.title}</div>
        <div className="flex flex-wrap gap-2">
          {project.technologies.map((tech) => (
            <div
              key={tech}
              className="inline-flex items-center rounded-md border border-panel-raised bg-panel-border px-2 py-0.5 text-xs font-semibold text-panel-muted transition-colors hover:bg-panel-raised hover:text-panel-foreground"
            >
              {tech}
            </div>
          ))}
        </div>
      </div>

      <div className="flex-grow px-6 py-2">
        <p className="text-sm text-panel-muted line-clamp-6">{project.description}</p>
      </div>

      <div className="flex items-center gap-4 px-6 pt-2 pb-6">
        {project.links.map((link) => (
          <ProjectLink key={link.type} {...link} />
        ))}
      </div>
    </div>
  );
}
