import type { ReactNode } from "react";
import { Rich } from "./Rich";
import type { RichText } from "@/content/types";

type Props = {
  id: string;
  title: string;
  subtitle?: RichText;
  /** Spans the full width, across the flight corridor. */
  wide?: boolean;
  children: ReactNode;
} & Record<`data-${string}`, string>;

export function Section({ id, title, subtitle, wide, children, ...data }: Props) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="section shell" data-wide={wide ? "" : undefined} {...data}>
      <div className={wide ? undefined : "column"} data-column={wide ? undefined : ""}>
        <header data-reveal className="mb-8 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 md:mb-12">
          <h2 id={`${id}-title`} className="heading">{title}</h2>
          {subtitle && <p className="text-ink-2"><Rich text={subtitle} /></p>}
        </header>
        {children}
      </div>
    </section>
  );
}
