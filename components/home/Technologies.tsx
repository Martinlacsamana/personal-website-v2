import { beat, PHASES } from "@/components/scene/phases";
import { Section } from "@/components/ui/Section";
import { sections, technologies } from "@/content/intro";

function Groups() {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-6 md:grid-cols-4">
      {technologies.map((g) => (
        <div key={g.group}>
          <dt className="label mb-2">{g.group}</dt>
          <dd className="text-small text-ink-2">{g.items.join(", ")}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A quiet footnote to the experience section, or a section of its own when there is none. */
export function Technologies({ attached }: { attached: boolean }) {
  if (!technologies.length) return null;
  if (!attached) {
    return (
      <Section id="technologies" {...sections.technologies} {...beat(PHASES.cutoff - 0.08)}>
        <Groups />
      </Section>
    );
  }
  return (
    <section id="technologies" aria-labelledby="technologies-title" className="shell pb-[calc(var(--section)/2)]" {...beat(PHASES.cutoff - 0.08)}>
      <div className="column border-t border-line pt-8">
        <h2 id="technologies-title" className="mb-6 font-medium">{sections.technologies.title}</h2>
        <Groups />
      </div>
    </section>
  );
}
