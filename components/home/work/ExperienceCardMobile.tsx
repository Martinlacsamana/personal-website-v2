import type { Experience } from "./content";
import { CompanyLine, ExperienceDescription, ExperienceImage } from "./ExperienceCardParts";

export default function ExperienceCardMobile({ experience }: { experience: Experience }) {
  return (
    <div className="flex flex-col w-full items-center gap-6">
      <div className="flex-1 space-y-6 max-w-xl text-center">
        <h2 className="w-full text-4xl font-normal text-foreground">{experience.title}</h2>
        <CompanyLine experience={experience} />
      </div>
      <ExperienceImage experience={experience} layout="stacked" />
      <ExperienceDescription experience={experience} className="w-5/6 mx-auto text-center" />
    </div>
  );
}
