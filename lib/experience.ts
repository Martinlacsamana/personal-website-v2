import type { Experience, Period, Role } from "@/content/experience";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const yearOf = (period: Period) => Number(String(period).slice(0, 4));

export function formatPeriod(period: Period) {
  const month = Number(String(period).slice(5));
  return month ? `${MONTHS[month - 1]} ${yearOf(period)}` : String(period);
}

export const formatRange = ({ start, end }: { start: Period; end?: Period }) =>
  `${formatPeriod(start)} – ${end === undefined ? "Present" : formatPeriod(end)}`;

/** Every role held at a company, oldest first. */
export const rolesOf = (job: Experience): Role[] => job.roles ?? [{ title: job.title, start: job.start, end: job.end, highlight: job.highlight }];

/** The full span at a company. */
export function tenureOf(job: Experience) {
  const roles = rolesOf(job);
  return { start: roles[0].start, end: roles[roles.length - 1].end };
}

export const isCurrent = (job: Experience) => tenureOf(job).end === undefined;
