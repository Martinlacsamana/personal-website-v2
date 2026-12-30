"use client";

import { projects } from "./content";
import ProjectCard from "./ProjectCard";
import { useScrollReveal } from "./useScrollReveal";

export default function Projects() {
  useScrollReveal(".project-card");

  return (
    <section className="w-full bg-background text-foreground py-16 px-4 md:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div id="projects" className="text-center mb-12 scroll-mt-20">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight uppercase mb-2">PROJECTS</h2>
          <p className="text-lg">
            From <span className="text-highlight-strong">passion projects</span> to quick builds.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 w-4/5 md:w-full mx-auto gap-6">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </div>
    </section>
  );
}
