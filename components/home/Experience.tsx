import { beat, PHASES } from "@/components/scene/phases";
import { Icon } from "@/components/ui/Icon";
import { Media } from "@/components/ui/Media";
import { OutLink } from "@/components/ui/OutLink";
import { Section } from "@/components/ui/Section";
import { Stack } from "@/components/ui/Stack";
import { experience, type Experience as Job, type Highlight, type Role } from "@/content/experience";
import { sections } from "@/content/intro";
import { formatRange, rolesOf, tenureOf, yearOf } from "@/lib/experience";
import { Expandable } from "./Expandable";
import { ExperienceIndex } from "./ExperienceIndex";

function Result({ highlight }: { highlight: Highlight }) {
  return (
    <div className="mt-4">
      <p className="max-w-[48ch] text-ink-2">{highlight.text}</p>
      {highlight.stats && (
        <dl className="mt-3 flex flex-wrap gap-x-10 gap-y-4">
          {highlight.stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse">
              <dt className="mt-1.5 text-small text-ink-2">{s.label}</dt>
              <dd className="display text-[clamp(2.25rem,1.6rem+2vw,3.25rem)] text-accent tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

/** Several titles at one company, oldest first like the rest of the list. */
function Roles({ roles }: { roles: Role[] }) {
  return (
    <ol className="border-l border-line-strong">
      {roles.map((role) => (
        <li key={role.title + role.start} className="relative pb-7 pl-6 last:pb-0">
          <span aria-hidden="true" className={`absolute top-2.5 -left-[4.5px] size-2 rounded-full ${role.end === undefined ? "bg-accent shadow-[0_0_12px_var(--color-accent)]" : "bg-ink-3"}`} />
          <p className="flex flex-wrap items-baseline gap-x-4">
            <span className="text-lead leading-tight text-ink">{role.title}</span>
            <span className="label">{formatRange(role)}</span>
          </p>
          {role.highlight && <Result highlight={role.highlight} />}
        </li>
      ))}
    </ol>
  );
}

function Company({ job }: { job: Job }) {
  if (!job.href) return job.company;
  return (
    <OutLink href={job.href} className="link link-title">
      {job.company}
      <span className="sr-only">, visit website</span>
      <Icon name="out" className="arrow arrow-out text-[0.6em] text-ink-3" />
    </OutLink>
  );
}

/** The role held now gets the most room. */
function Current({ job, roles }: { job: Job; roles: Role[] }) {
  return (
    <article data-reveal className="grid gap-6 md:grid-cols-[1fr_1.15fr] md:items-center md:gap-x-12 md:gap-y-10">
      <header>
        <h3 className="heading"><Company job={job} /></h3>
        <div className="mt-4 max-w-[32ch] space-y-3 text-lead text-ink-2">
          {job.summary.map((p) => <p key={p}>{p}</p>)}
        </div>
        {job.status && <p className="mt-2 text-small text-ink-3">{job.status}</p>}
      </header>
      {job.image && <Media image={job.image} href={job.href} sizes="(min-width: 768px) 40vw, 100vw" className="aspect-[16/10] md:col-start-2 md:row-span-2 md:row-start-1 md:aspect-[4/3]" />}
      <div className="space-y-6">
        <Roles roles={roles} />
        <Stack items={job.stack} />
      </div>
    </article>
  );
}

function Past({ job, roles }: { job: Job; roles: Role[] }) {
  const grouped = roles.length > 1;
  return (
    <article data-reveal className="grid gap-5 md:grid-cols-2 md:gap-10 lg:gap-12">
      <Media image={job.image} href={job.href} sizes="(min-width: 768px) 40vw, 100vw" className={`aspect-[5/2] md:order-2 md:aspect-[3/2] ${job.image ? "" : "max-md:hidden"}`} />
      <div className="space-y-3 md:space-y-4">
        <header>
          {!grouped && <p className="label mb-2 md:mb-3">{formatRange(roles[0])}</p>}
          <h3 className="title"><Company job={job} /></h3>
          {!grouped && <p className="mt-2 text-ink">{roles[0].title}</p>}
          {job.status && <p className="mt-1 text-small text-ink-3">{job.status}</p>}
        </header>
        <Expandable paragraphs={job.summary} about={job.company} />
        {grouped ? <Roles roles={roles} /> : roles[0].highlight && <Result highlight={roles[0].highlight} />}
        <Stack items={job.stack} />
      </div>
    </article>
  );
}

export function Experience() {
  if (!experience.length) return null;
  return (
    <Section id="experience" {...sections.experience} {...beat(PHASES.burn + 0.04)}>
      <div>
        {experience.length > 1 && experience.length <= 12 && <ExperienceIndex items={experience.map((job) => ({ id: job.id, company: job.company, start: yearOf(tenureOf(job).start) }))} />}
        <ol className="space-y-10 md:space-y-20">
          {experience.map((job) => {
            const current = tenureOf(job).end === undefined;
            const Entry = current ? Current : Past;
            return (
              <li key={job.id} id={job.id} className={`group md:scroll-mt-12 ${current ? "border-t border-line pt-10 md:pt-20" : ""}`}>
                <Entry job={job} roles={rolesOf(job)} />
              </li>
            );
          })}
        </ol>
      </div>
    </Section>
  );
}
