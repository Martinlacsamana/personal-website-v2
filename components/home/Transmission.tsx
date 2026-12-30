import type { CSSProperties } from "react";
import { beat, PHASES, stretch } from "@/components/scene/phases";
import { transmission } from "@/content/intro";
import { ScrollCue } from "@/components/ui/ScrollCue";

export function Transmission() {
  const { command, lines } = transmission;
  if (!lines.length) return null;
  return (
    <section id="intro" aria-label="Introduction" className="intro">
      <div className="pin-track" {...stretch(PHASES.ascent, 0.22)} aria-hidden="true" />
      <ScrollCue to={0.85} settle={4} />
      <span className="pin-fallback" {...beat(PHASES.ascent + 0.04)} aria-hidden="true" />
      <div className="intro-stage shell">
        <div className="column" data-column="">
          <p className="mb-8 font-mono md:mb-10 text-small text-ink-3" data-reveal><span aria-hidden="true">$ </span>{command}</p>
          <ol className="space-y-4 md:space-y-6">
            {lines.map((line, i) => {
              // The reply waits a beat longer than the lines before it.
              const at = (i + (i === lines.length - 1 ? 0.6 : 0)) / (lines.length + 0.6);
              return (
                <li key={i} style={{ "--at": at } as CSSProperties}
                  className="cue-line grid grid-cols-[1.25rem_1fr] items-baseline gap-x-3 sm:grid-cols-[1.25rem_7rem_1fr]">
                  <span aria-hidden="true" className={`font-mono text-small ${line.prompt === "?" ? "text-accent" : "text-ink-3"}`}>{line.prompt}</span>
                  <span className="label">{line.speaker}</span>
                  <span className={`col-start-2 font-serif text-[clamp(1.5rem,1.2rem+1.2vw,2.125rem)] leading-snug sm:col-start-3 ${line.speaker ? "text-ink" : "italic text-ink-2"}`}>
                    {line.text}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
