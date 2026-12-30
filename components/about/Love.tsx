import { beat, gap, NIGHT } from "@/components/scene/phases";
import { Rich } from "@/components/ui/Rich";
import { about } from "@/content/about";

export function Love() {
  const { love, why } = about;
  return (
    <>
      <section aria-labelledby="love-title" className="shell pt-(--section) pb-(--section)">
        <div className="spine" data-reveal {...beat(NIGHT.love)}>
          <p className="mb-4 font-serif text-lead italic text-ink-2">{about.bridge}</p>
          <h2 id="love-title" className="serif-display"><Rich text={love.heading} /></h2>
        </div>
        <ol className="spine mt-14 md:mt-20">
          {love.examples.map((e, i) => (
            <li key={e.lead} data-reveal {...beat(NIGHT.kind[Math.min(i, NIGHT.kind.length - 1)])} className="kindness">
              <span className="spark" aria-hidden="true" />
              <p className="serif-lead max-w-[30rem] text-ink-2"><span className="text-ink">{e.lead}</span> {e.text}</p>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="why-title" className="shell">
        <div data-reveal className="spine">
          <h2 id="why-title" className="mb-4 font-serif text-lead italic text-ink-2">{why.heading}</h2>
          <p className="serif-lead max-w-[32ch] text-ink">{why.lead}</p>
          <div className="prose-serif mt-10 max-w-[38rem] space-y-6">
            {why.body.map((p, i) => <p key={i}><Rich text={p} /></p>)}
          </div>
        </div>
      </section>
      <div className="h-[50svh]" {...beat(NIGHT.window)} {...gap} aria-hidden="true" />
    </>
  );
}
