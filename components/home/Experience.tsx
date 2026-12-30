import { beat, PHASES } from "@/components/scene/phases";
import { Icon } from "@/components/ui/Icon";
import { Media } from "@/components/ui/Media";
import { OutLink } from "@/components/ui/OutLink";
import { Section } from "@/components/ui/Section";
import { Stack } from "@/components/ui/Stack";
import { experience, type Experience as Job, type Role } from "@/content/experience";
import { sections } from "@/content/intro";
import { formatRange, rolesOf, tenureOf, yearOf } from "@/lib/experience";
import { Expandable } from "./Expandable";
import { ExperienceIndex } from "./ExperienceIndex";

const Dot = () => <span className="size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />;

/** Several titles at one company, latest first. */
function Roles({ roles }: { roles: Role[] }) {
  return (
    <ol className="mt-5 border-l border-line md:mt-6">
      {roles.toReversed().map((role) => (
        <li key={role.title + role.start} className="relative pb-5 pl-5 last:pb-0">
          <span aria-hidden="true" className={`absolute top-2.5 -left-[3.5px] size-1.5 rounded-full ${role.end === undefined ? "bg-accent" : "bg-ink-3"}`} />
          <p className={role.end === undefined ? "text-ink" : "text-ink-2"}>{role.title}</p>
          <p className="label mt-1">{formatRange(role)}</p>
          {role.highlight && <p className="mt-2 max-w-[48ch] text-small text-ink-2">{role.highlight}</p>}
        </li>
      ))}
    </ol>
  );
}

function Entry({ job }: { job: Job }) {
  const tenure = tenureOf(job);
  const roles = rolesOf(job);
  const current = tenure.end === undefined;
  const grouped = roles.length > 1;
  return (
    <li id={job.id} className={`group md:scroll-mt-16 ${current ? "md:pt-8" : ""}`}>
      <article data-reveal className={`grid gap-5 ${current ? "md:gap-10" : "md:grid-cols-2 md:gap-10 lg:gap-12"}`}>
        {job.image && (
          <Media image={job.image} href={job.href}
            sizes={current ? "(min-width: 1100px) 65vw, 100vw" : "(min-width: 768px) 40vw, 100vw"}
            className={current ? "aspect-[2/1] md:aspect-[21/9]" : "aspect-[5/2] md:order-2 md:aspect-[3/2]"} />
        )}
        <div className={current ? "grid gap-5 md:grid-cols-2 md:gap-12" : "space-y-3 md:space-y-4"}>
          <div>
            <header>
              <p className="label mb-2 flex md:mb-3 items-center gap-2">
                {current && !grouped && <Dot />}
                {formatRange(tenure)}
              </p>
              <h3 className="title">
                {job.href ? (
                  <OutLink href={job.href} className="link link-title">
                    {job.company}
                    <span className="sr-only">, visit website</span>
                    <Icon name="out" className="arrow arrow-out text-[0.6em] text-ink-3" />
                  </OutLink>
                ) : job.company}
              </h3>
              {!grouped && <p className="mt-2 text-ink">{roles[0].title}</p>}
              {job.status && <p className="mt-1 text-small text-ink-3">{job.status}</p>}
            </header>
            {grouped && <Roles roles={roles} />}
          </div>
          <div className={`space-y-4 ${current ? "md:pt-8" : ""}`}>
            <Expandable paragraphs={job.summary} />
            {!grouped && roles[0].highlight && <p className="max-w-[60ch] text-ink-2">{roles[0].highlight}</p>}
            <Stack items={job.stack} />
          </div>
        </div>
      </article>
    </li>
  );
}

export function Experience() {
  if (!experience.length) return null;
  return (
    <Section id="experience" {...sections.experience} {...beat(PHASES.burn + 0.04)}>
      <div>
        <ExperienceIndex items={experience.map((job) => ({ id: job.id, company: job.company, start: yearOf(tenureOf(job).start) }))} />
        <ol className="space-y-10 md:space-y-20">
          {experience.map((job) => <Entry key={job.id} job={job} />)}
        </ol>
      </div>
    </Section>
  );
}
