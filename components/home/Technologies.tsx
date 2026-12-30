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

/** A quiet footnote to the accomplishments. */
export function TechnologyList() {
  if (!technologies.length) return null;
  return (
    <div id="technologies" {...beat(PHASES.coast - 0.06)} className="mt-14 border-t border-line pt-8 md:mt-20">
      <h3 className="mb-6 font-medium">{sections.technologies.title}</h3>
      <Groups />
    </div>
  );
}

/** Stands alone when there are no accomplishments to follow. */
export function Technologies() {
  if (!technologies.length) return null;
  return (
    <Section id="technologies" {...sections.technologies} {...beat(PHASES.coast - 0.06)}>
      <Groups />
    </Section>
  );
}
