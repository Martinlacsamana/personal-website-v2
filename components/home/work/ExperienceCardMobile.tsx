import type { Experience } from "./content";
import { CompanyLine, ExperienceDescription, ExperienceImage, ExperienceTitle } from "./ExperienceCardParts";

export default function ExperienceCardMobile({ experience }: { experience: Experience }) {
  return (
    <div className="flex flex-col w-full items-center gap-6">
      <div className="flex-1 space-y-6 max-w-xl text-center">
        <ExperienceTitle experience={experience} className="w-full" />
        <CompanyLine experience={experience} />
      </div>
      <ExperienceImage experience={experience} layout="stacked" />
      <ExperienceDescription experience={experience} className="w-5/6 mx-auto text-center" />
    </div>
  );
}
