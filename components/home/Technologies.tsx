import { beat, PHASES } from "@/components/scene/phases";
import { Section } from "@/components/ui/Section";
import { sections, technologies } from "@/content/intro";

export function Technologies() {
  if (!technologies.length) return null;
  return (
    <Section id="technologies" {...sections.technologies} {...beat(PHASES.coast)}>
      <dl data-reveal className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
        {technologies.map((g) => (
          <div key={g.group} className="border-t border-line pt-4">
            <dt className="label mb-4">{g.group}</dt>
            {g.items.map((t) => <dd key={t} className="py-1 text-ink-2">{t}</dd>)}
          </div>
        ))}
      </dl>
    </Section>
  );
}
