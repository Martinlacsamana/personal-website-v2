import Image from "next/image";
import type { CSSProperties } from "react";
import { beat, PHASES } from "@/components/scene/phases";
import { Cover } from "@/components/ui/Cover";
import { Arrow, Icon } from "@/components/ui/Icon";
import { OutLink } from "@/components/ui/OutLink";
import { Section } from "@/components/ui/Section";
import { Stack } from "@/components/ui/Stack";
import { accomplishments } from "@/content/accomplishments";
import { experience, type Experience as Job, type Highlight, type Role } from "@/content/experience";
import { sections } from "@/content/intro";
import type { WorkImage } from "@/content/types";
import { formatRange, isCurrent, rolesOf, tenureOf, yearOf } from "@/lib/experience";
import { Expandable } from "./Expandable";
import { ExperienceStage } from "./ExperienceStage";

const anchors = new Set(accomplishments.flatMap((a) => [a.id, ...a.highlights.flatMap((h) => (h.id ? [h.id] : []))]));

function Result({ highlight }: { highlight: Highlight }) {
  return (
    <div className="mt-1.5">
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
      {highlight.card && anchors.has(highlight.card) && (
        <a href={`#${highlight.card}`} className="link -mb-2.5 text-small">
          <span className="link-text">More of this story</span><Arrow dir="down" />
        </a>
      )}
    </div>
  );
}

/** Several titles at one company, newest on top. */
function Roles({ roles }: { roles: Role[] }) {
  return (
    <ol className="border-l border-line-strong">
      {[...roles].reverse().map((role) => (
        <li key={role.title + role.start} className="relative pb-5 pl-6 last:pb-0">
          <span aria-hidden="true" className="path-mark" data-now={role.end === undefined || undefined} />
          <p className="flex flex-wrap items-baseline gap-x-4">
            <span className="text-[1.1875rem] leading-tight text-ink">{role.title}</span>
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

const STAGE = 16 / 10;

/** Screenshots, and pictures too far from the stage's shape to crop well, stay whole on it. */
function whole(image: WorkImage) {
  const ratio = image.width / image.height;
  return image.kind === "screenshot" || ratio < STAGE * 0.8 || ratio > STAGE * 1.25;
}

/** The link repeats the one in the heading for pointer users. */
function Picture({ image, href }: { image?: WorkImage; href?: string }) {
  return (
    <div className="path-picture" data-kind={image?.kind ?? "cover"} data-whole={(image && whole(image)) || undefined}
      style={image && ({ "--ratio": (image.width / image.height).toFixed(3) } as CSSProperties)}>
      {image ? (
        <span className="path-art">
          <Image src={image.src} alt={image.alt} fill sizes="(min-width: 1100px) 32vw, (min-width: 768px) 46vw, 100vw" quality={85}
            style={image.focus ? { objectPosition: image.focus } : undefined} />
        </span>
      ) : <Cover />}
      {href && <a href={href} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true" className="absolute inset-0 z-[2]" />}
    </div>
  );
}

function Detail({ job }: { job: Job }) {
  const roles = rolesOf(job);
  const current = isCurrent(job);
  const grouped = roles.length > 1;
  return (
    <div className="path-copy">
      <header>
        {/* Grouped roles each carry their own dates. */}
        {!grouped && <p className="label path-date">{formatRange(tenureOf(job))}</p>}
        <h3 className="title"><Company job={job} /></h3>
        {!grouped && <p className="mt-2 text-ink">{roles[0].title}</p>}
        {job.status && <p className="mt-1 text-small text-ink-3">{job.status}</p>}
      </header>
      {current ? (
        <div className="path-summary space-y-3 text-lead text-ink-2">{job.summary.map((p) => <p key={p}>{p}</p>)}</div>
      ) : <Expandable paragraphs={job.summary} about={job.company} />}
      {grouped ? <Roles roles={roles} /> : roles[0].highlight && <Result highlight={roles[0].highlight} />}
      <Stack items={job.stack} />
    </div>
  );
}

export function Experience() {
  if (!experience.length) return null;
  const stops = experience.map((job) => {
    const current = isCurrent(job);
    return {
      id: job.id, company: job.company, year: yearOf(tenureOf(job).start), current,
      picture: current && !job.image ? undefined : <Picture image={job.image} href={job.href} />,
      detail: <Detail job={job} />,
    };
  });
  return (
    <Section id="experience" {...sections.experience} {...beat(PHASES.burn + 0.04)}>
      <ExperienceStage stops={stops} />
    </Section>
  );
}
