import { beat, PHASES } from "@/components/scene/phases";
import { Icon } from "@/components/ui/Icon";
import { Media, ToneFilter } from "@/components/ui/Media";
import { OutLink } from "@/components/ui/OutLink";
import { Section } from "@/components/ui/Section";
import { Stack } from "@/components/ui/Stack";
import { experience, type Experience as Job, type Highlight, type Role } from "@/content/experience";
import { sections } from "@/content/intro";
import { formatRange, rolesOf, tenureOf, yearOf } from "@/lib/experience";
import { Expandable } from "./Expandable";
import { ExperienceStage } from "./ExperienceStage";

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

const isCurrent = (job: Job) => tenureOf(job).end === undefined;

function Entry({ job }: { job: Job }) {
  const roles = rolesOf(job);
  const current = isCurrent(job);
  const grouped = roles.length > 1;
  return (
    <article className="group climb-entry">
      <div className="climb-inline">
        {(job.image || !current) && <Media image={job.image} href={job.href} toned sizes="(min-width: 768px) 40vw, 100vw" className={`aspect-[16/9] md:aspect-[4/3] ${job.image ? "" : "max-md:hidden"}`} />}
      </div>
      <div className={current ? "space-y-8" : "space-y-4 md:space-y-5"}>
        <header>
          <p className={`label mb-3 ${current ? "text-accent" : ""}`}>{current ? "Now" : formatRange(tenureOf(job))}</p>
          <h3 className={current ? "heading" : "title"}><Company job={job} /></h3>
          {!grouped && <p className="mt-2 text-ink">{roles[0].title}</p>}
          {job.status && <p className="mt-1 text-small text-ink-3">{job.status}</p>}
          {current && (
            <div className="mt-5 max-w-[30ch] space-y-3 text-lead text-ink-2">
              {job.summary.map((p) => <p key={p}>{p}</p>)}
            </div>
          )}
        </header>
        {!current && <Expandable paragraphs={job.summary} about={job.company} />}
        {grouped ? <Roles roles={roles} /> : roles[0].highlight && <Result highlight={roles[0].highlight} />}
        <Stack items={job.stack} />
      </div>
    </article>
  );
}

export function Experience() {
  if (!experience.length) return null;
  const stops = experience.map((job) => ({
    id: job.id, company: job.company, year: yearOf(tenureOf(job).start), image: job.image, href: job.href, live: isCurrent(job) && !job.image,
  }));
  return (
    <Section id="experience" {...sections.experience} {...beat(PHASES.burn + 0.04)}>
      <ToneFilter />
      <ExperienceStage stops={stops}>
        {experience.map((job) => (
          <li key={job.id} id={job.id} data-role="" data-current={isCurrent(job) || undefined}><Entry job={job} /></li>
        ))}
      </ExperienceStage>
    </Section>
  );
}
