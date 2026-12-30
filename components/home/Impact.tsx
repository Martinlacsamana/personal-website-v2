import { beat, PHASES } from "@/components/scene/phases";
import { Arrow } from "@/components/ui/Icon";
import { experience } from "@/content/experience";
import { impact } from "@/content/intro";

/** On narrow screens this stretch pins in place while the vehicle crosses below the text. */
export function Impact() {
  const linked = experience.some((e) => e.id === impact.experienceId);
  return (
    <section id="impact" aria-labelledby="impact-title" className="impact">
      <div className="impact-track" data-gap="pinned" aria-hidden="true">
        <span className="absolute inset-x-0 top-0 h-svh" {...beat(0.25)} />
        <span className="absolute inset-x-0 bottom-0 h-svh" {...beat(0.47)} />
      </div>
      <span className="absolute inset-x-0 top-[38%] hidden h-px lane:block" {...beat(PHASES.bloom)} aria-hidden="true" />
      <span className="absolute inset-x-0 top-[66%] hidden h-px lane:block" {...beat(PHASES.separation + 0.04)} aria-hidden="true" />
      <div className="impact-stage shell">
        <div className="column" data-reveal>
          <h2 id="impact-title" className="display">
            <span className="block text-lead tracking-normal text-ink-2 [font-stretch:100%]">{impact.lead}</span>{" "}
            <span className="my-3 block text-[clamp(2.5rem,min(12.5vw,1.5rem+6vw),7.5rem)] leading-none whitespace-nowrap text-accent tabular-nums">{impact.figure}</span>{" "}
            <span className="block text-lead tracking-normal text-ink-2 [font-stretch:100%]">{impact.tail}</span>
          </h2>
          {linked && (
            <a href={`#${impact.experienceId}`} className="link mt-4 lane:mt-8"><span className="link-text">{impact.action}</span><Arrow dir="down" /></a>
          )}
        </div>
      </div>
    </section>
  );
}
