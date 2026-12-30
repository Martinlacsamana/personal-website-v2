import { beat, PHASES } from "@/components/scene/phases";
import { Arrow } from "@/components/ui/Icon";
import { OutLink } from "@/components/ui/OutLink";
import { Section } from "@/components/ui/Section";
import { sections } from "@/content/intro";
import { writing } from "@/content/writing";

const format = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", timeZone: "UTC" });

export function Writing() {
  if (!writing.length) return null;
  return (
    <Section id="writing" {...sections.writing} {...beat(PHASES.coast - 0.04)}>
      <ul className="border-t border-line">
        {writing.map((w) => (
          <li key={w.href} className="border-b border-line">
            <OutLink href={w.href} className="link link-row">
              <span>
                <span className="block text-lead">{w.title}</span>
                {w.kind && <span className="text-small text-ink-3">{w.kind}</span>}
              </span>
              <span className="label flex items-center gap-3 whitespace-nowrap">
                <time dateTime={w.date}>{format.format(new Date(w.date))}</time>
                <Arrow dir="out" />
              </span>
            </OutLink>
          </li>
        ))}
      </ul>
    </Section>
  );
}
