import { beat, gap, PHASES } from "@/components/scene/phases";
import { Arrow } from "@/components/ui/Icon";
import { experience } from "@/content/experience";
import { impact } from "@/content/intro";

export function Impact() {
  const linked = experience.some((e) => e.id === impact.experienceId);
  return (
    <section id="impact" aria-labelledby="impact-title" className="relative flex flex-col justify-center py-16 lane:min-h-[120svh]">
      <div className="gap-window" {...gap} {...beat(PHASES.bloom)} aria-hidden="true" />
      <div className="shell" {...beat(PHASES.bloom)} data-clear="">
        <div className="column" data-reveal>
          <h2 id="impact-title" className="display">
            <span className="block text-lead tracking-normal text-ink-2 [font-stretch:100%]">{impact.lead}</span>{" "}
            <span className="my-3 block text-[clamp(3.25rem,1rem+6.6vw,7.5rem)] leading-none text-accent tabular-nums">{impact.figure}</span>{" "}
            <span className="block text-lead tracking-normal text-ink-2 [font-stretch:100%]">{impact.tail}</span>
          </h2>
          {linked && (
            <a href={`#${impact.experienceId}`} className="link mt-8"><span className="link-text">{impact.action}</span><Arrow dir="down" /></a>
          )}
        </div>
      </div>
      <div className="h-[30svh] lane:absolute lane:inset-x-0 lane:bottom-0 lane:h-px" {...beat(PHASES.separation)} aria-hidden="true" />
    </section>
  );
}
