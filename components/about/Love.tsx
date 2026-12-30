import type { CSSProperties } from "react";
import { Rich } from "@/components/ui/Rich";
import { about } from "@/content/about";

export function Love() {
  const { love, why } = about;
  return (
    <>
      <section aria-labelledby="love-title" className="shell pb-(--section)">
        <h2 id="love-title" data-reveal className="display text-[clamp(2.75rem,1.5rem+4.5vw,5.5rem)] md:ml-[16.66%]"><Rich text={love.heading} /></h2>
        <ul className="mt-14 grid gap-10 md:mt-20 md:grid-cols-3 md:gap-8">
          {love.examples.map((e, i) => (
            <li key={e.lead} data-reveal style={{ "--delay": `${i * 60}ms` } as CSSProperties} className="border-t border-line-strong pt-6 text-lead text-ink-2">
              <span className="text-ink">{e.lead}</span> {e.text}
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="why-title" className="shell grid gap-6 pb-(--section) md:grid-cols-12">
        <h2 id="why-title" className="label md:col-span-3 md:pt-3">{why.heading}</h2>
        <div data-reveal className="md:col-span-8">
          <p className="max-w-[30ch] font-serif text-[clamp(1.75rem,1.3rem+1.5vw,2.5rem)] leading-[1.25] text-ink">{why.lead}</p>
          <div className="prose-serif mt-10 max-w-[40rem] space-y-6">
            {why.body.map((p, i) => <p key={i}><Rich text={p} /></p>)}
          </div>
        </div>
      </section>
    </>
  );
}
