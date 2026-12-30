import { beat, PHASES } from "@/components/scene/phases";
import { Icon } from "@/components/ui/Icon";
import { Media } from "@/components/ui/Media";
import { OutLink } from "@/components/ui/OutLink";
import { Section } from "@/components/ui/Section";
import { Stack } from "@/components/ui/Stack";
import { experience, type Experience as Role } from "@/content/experience";
import { sections } from "@/content/intro";
import { Expandable } from "./Expandable";
import { ExperienceIndex } from "./ExperienceIndex";

function Entry({ role, at }: { role: Role; at: number }) {
  const current = role.end === undefined;
  return (
    <li id={role.id} {...beat(at)} className={`group scroll-mt-8 ${current ? "md:pt-12" : ""}`}>
      <article data-reveal className={`grid gap-6 ${current ? "md:gap-10" : "xl:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] xl:gap-10"}`}>
        {role.image && (
          <Media image={role.image} href={role.href}
            sizes={current ? "(min-width: 1100px) 50vw, 100vw" : "(min-width: 1280px) 25vw, (min-width: 1024px) 50vw, 100vw"}
            className={current ? "aspect-video md:aspect-[2/1]" : "aspect-video md:aspect-[16/10] xl:order-2"} />
        )}
        <div className={current ? "grid gap-4 md:grid-cols-2 md:gap-10" : "space-y-4"}>
          <header>
            <p className="label mb-3 flex items-center gap-2">
              {current && <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />}
              {role.start} – {role.end ?? "Present"}
            </p>
            <h3 className="title">
              {role.href ? (
                <OutLink href={role.href} className="link link-title">
                  {role.company}
                  <span className="sr-only">, visit website</span>
                  <Icon name="out" className="arrow arrow-out text-[0.6em] text-ink-3" />
                </OutLink>
              ) : role.company}
            </h3>
            <p className="mt-2 text-ink">{role.title}</p>
            {role.status && <p className="mt-1 text-small text-ink-3">{role.status}</p>}
          </header>
          <div className="space-y-4">
            <Expandable paragraphs={role.summary} />
            <Stack items={role.stack} />
          </div>
        </div>
      </article>
    </li>
  );
}

export function Experience() {
  if (!experience.length) return null;
  const span = PHASES.cutoff - 0.06 - PHASES.burn;
  return (
    <Section id="experience" {...sections.experience} {...beat(PHASES.burn - 0.02)}>
      <div className="grid gap-10 lg:grid-cols-[13rem_minmax(0,1fr)] xl:gap-14">
        <ExperienceIndex items={experience.map(({ id, company, start }) => ({ id, company, start }))} />
        <ol className="space-y-16 md:space-y-24">
          {experience.map((role, i) => <Entry key={role.id} role={role} at={PHASES.burn + (span * i) / Math.max(1, experience.length - 1)} />)}
        </ol>
      </div>
    </Section>
  );
}
