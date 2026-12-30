import { beat, gap, NIGHT } from "@/components/scene/phases";
import { Rich } from "@/components/ui/Rich";
import { about } from "@/content/about";

const STEPS = ["", "md:ml-[8%]", "md:ml-[16%]"];

export function Love() {
  const { love, why } = about;
  return (
    <>
      <section aria-labelledby="love-title" className="shell pt-(--section) pb-(--section)">
        <div className="spine" data-reveal {...beat(NIGHT.love)}>
          <p className="mb-4 font-serif text-lead italic text-ink-2">{about.bridge}</p>
          <h2 id="love-title" className="serif-display"><Rich text={love.heading} /></h2>
        </div>
        <ol className="spine mt-14 space-y-12 md:mt-20 md:space-y-16">
          {love.examples.map((e, i) => (
            <li key={e.lead} data-reveal {...beat(NIGHT.kind[Math.min(i, NIGHT.kind.length - 1)])}
              className={`grid max-w-[34rem] grid-cols-[2.5rem_1fr] items-baseline md:grid-cols-[4rem_1fr] ${STEPS[i % STEPS.length]}`}>
              <span className="label text-accent!" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
              <p className="serif-lead text-ink-2"><span className="text-ink">{e.lead}</span> {e.text}</p>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="why-title" className="shell">
        <h2 id="why-title" className="sr-only">{why.heading}</h2>
        <div data-reveal className="spine">
          <p className="serif-lead max-w-[32ch] text-ink">{why.lead}</p>
          <div className="prose-serif mt-10 max-w-[38rem] space-y-6">
            {why.body.map((p, i) => <p key={i}><Rich text={p} /></p>)}
          </div>
        </div>
      </section>
      <div className="h-[90svh]" {...beat(NIGHT.window)} {...gap} aria-hidden="true" />
    </>
  );
}
