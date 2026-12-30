import Image from "next/image";
import { cn } from "@/lib/utils";
import type { Experience } from "./content";

type PartProps = { experience: Experience };

export function ExperienceTitle({ experience, className }: PartProps & { className: string }) {
  return <h2 className={cn("text-4xl font-normal text-foreground", className)}>{experience.title}</h2>;
}

export function CompanyLine({ experience }: PartProps) {
  return (
    <h1 className="text-lg text-foreground font-semibold">
      {experience.company} <span className="mx-2">·</span> <span className="italic font-light">{experience.years}</span>
    </h1>
  );
}

export function ExperienceDescription({ experience, className }: PartProps & { className: string }) {
  return (
    <div className={cn("text-foreground text-sm", className)}>
      <div className="space-y-6 text-xs opacity-60">
        {experience.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </div>
  );
}

const IMAGE_LAYOUTS = {
  wide: { frame: "w-experience h-75", image: "object-cover", width: 550, height: 300, sizes: undefined },
  stacked: { frame: "w-4/5", image: "w-full h-auto", width: 300, height: 150, sizes: "100vw" },
};

export function ExperienceImage({ experience, layout }: PartProps & { layout: keyof typeof IMAGE_LAYOUTS }) {
  const { frame, image, width, height, sizes } = IMAGE_LAYOUTS[layout];

  return (
    <div className={cn("group relative overflow-hidden rounded-md flex-shrink-0 bg-placeholder", frame)}>
      <Image
        src={experience.image}
        alt="Experience image"
        width={width}
        height={height}
        sizes={sizes}
        className={cn("rounded-md transition-all duration-300 group-hover:scale-105 group-hover:blur-sm", image)}
      />
      <div className="absolute inset-0 flex items-center justify-center border-2 border-transparent bg-background/0 transition-all duration-300 group-hover:border-placeholder group-hover:bg-background/70">
        <span className="rounded-lg bg-cta px-4 py-2 text-foreground opacity-0 scale-0 transition-transform duration-300 group-hover:opacity-100 group-hover:scale-100">
          {experience.hoverLabel}
        </span>
      </div>
      {experience.link && (
        <a
          href={experience.link}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute inset-0"
          aria-label="Visit Website"
        />
      )}
    </div>
  );
}
