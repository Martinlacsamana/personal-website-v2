"use client"

import { useState } from "react"
import { Github, Globe, PlayCircle } from "lucide-react"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "./card"
import { Badge } from "./badge"
import { projects } from "./content";
import { useScrollReveal } from "./useScrollReveal";


const Projects = () => {
  const [hoveredProject, setHoveredProject] = useState<string | null>(null)

  useScrollReveal(".project-card");


  return (
    <section className="w-full bg-black text-white py-16 px-4 md:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div id="projects" className="text-center mb-12 scroll-mt-20">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight uppercase mb-2">PROJECTS</h2>
          <p className="text-lg">
            From <span className="text-yellow-500">passion projects</span> to quick builds.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 w-4/5 md:w-full mx-auto gap-6">
          {projects.map((project) => (
            <Card
              key={project.id}
              className="project-card bg-zinc-900 border-zinc-800 text-white overflow-hidden flex flex-col h-full transition-all duration-300 hover:border-yellow-500"
              onMouseEnter={() => setHoveredProject(project.id)}
              onMouseLeave={() => setHoveredProject(null)}
            >
              <div className="relative overflow-hidden aspect-video">
                <div
                  className="w-full h-full bg-cover bg-center"
                  style={{
                    backgroundImage: `url(${project.image})`,
                    transform: hoveredProject === project.id ? "scale(1.05)" : "scale(1)",
                    transition: "transform 0.5s ease",
                  }}
                />
              </div>

              <CardHeader className="pb-2">
                <CardTitle className="text-xl font-bold">{project.title}</CardTitle>
                <div className="flex flex-wrap gap-2 mt-2">
                  {project.technologies.map((tech) => (
                    <Badge 
                      key={tech} 
                      variant="outline" 
                      className="bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200 transition-colors text-xs px-2 py-0.5 rounded-md"
                    >
                      {tech}
                    </Badge>
                  ))}
                </div>
              </CardHeader>

              <CardContent className="py-2 flex-grow">
                <p className="text-sm text-zinc-400 line-clamp-6">{project.description}</p>
              </CardContent>

              <CardFooter className="pt-2 flex gap-4">
                {project.links.map((link) => (
                  <a
                    key={link.type}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center text-sm text-zinc-400 hover:text-yellow-500 transition-colors"
                  >
                    {link.type === "website" && <Globe className="h-4 w-4 mr-1" />}
                    {link.type === "demo" && <PlayCircle className="h-4 w-4 mr-1" />}
                    {link.type === "github" && <Github className="h-4 w-4 mr-1" />}
                    {link.type.charAt(0).toUpperCase() + link.type.slice(1)}
                  </a>
                ))}
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Projects