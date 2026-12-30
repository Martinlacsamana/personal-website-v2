import type { Experience } from "./content";
import { CompanyLine, ExperienceDescription, ExperienceImage, ExperienceTitle } from "./ExperienceCardParts";

export default function ExperienceCard({ experience }: { experience: Experience }) {
  const text = (
    <div className="flex-1 space-y-6 max-w-xl">
      <ExperienceTitle experience={experience} className="w-3/4" />
      <CompanyLine experience={experience} />
      <ExperienceDescription experience={experience} className="w-3/4" />
    </div>
  );
  const image = <ExperienceImage experience={experience} layout="wide" />;

  return (
    <div className="flex w-full justify-center">
      <div className="flex w-11/12 items-center justify-center gap-8">
        {experience.imageSide === "right" ? (
          <>
            {text}
            {image}
          </>
        ) : (
          <>
            {image}
            <div className="pl-12">{text}</div>
          </>
        )}
      </div>
    </div>
  );
}
