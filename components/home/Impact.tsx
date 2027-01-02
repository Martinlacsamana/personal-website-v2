import { PHASES, stretch } from "@/components/scene/phases";
import { Arrow } from "@/components/ui/Icon";
import { accomplishments } from "@/content/accomplishments";
import { impact } from "@/content/intro";
import { ScrollCue } from "@/components/ui/ScrollCue";

/** Pins in place while the plume blooms and the stages separate. */
export function Impact() {
  const linked = accomplishments.some((a) => a.id === impact.accomplishmentId || a.highlights.some((h) => h.id === impact.accomplishmentId));
  return (
    <section id="impact" aria-labelledby="impact-title" className="impact">
      <div className="pin-track" data-gap="pinned" {...stretch(0.29, PHASES.separation + 0.07)} aria-hidden="true" />
      <span className="pin-fallback" {...stretch(0.25, PHASES.separation + 0.08)} aria-hidden="true" />
      <ScrollCue from={0.1} to={0.45} />
      <div className="impact-stage shell">
        <div className="impact-caption" data-caption="">
          <div className="column" data-reveal>
            <h2 id="impact-title" className="display">
              <span className="block text-lead tracking-normal text-ink-2 [font-stretch:100%]">{impact.lead}</span>{" "}
              <span className="cue-warm my-3 block text-[clamp(2.5rem,min(12.5vw,1.5rem+6vw,16svh),7.5rem)] leading-none whitespace-nowrap tabular-nums">{impact.figure}</span>{" "}
              <span className="block text-lead tracking-normal text-ink-2 [font-stretch:100%]">{impact.tail}</span>
            </h2>
            {linked && (
              <a href={`#${impact.accomplishmentId}`} className="link mt-4 lane:mt-8"><span className="link-text">{impact.action}</span><Arrow dir="down" /></a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
