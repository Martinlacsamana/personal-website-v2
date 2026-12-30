import { beat, NIGHT } from "@/components/scene/phases";
import { bindDashes, Rich } from "@/components/ui/Rich";
import { about } from "@/content/about";

export function Love() {
  const { love, why } = about;
  return (
    <>
      <section aria-labelledby="love-title" className="passage" data-slots="1.6">
        <div className="shell">
          <div className="spine" {...beat(NIGHT.love)}>
            <p className="mb-3 font-serif text-lead italic text-ink-2">{about.bridge}</p>
            <h2 id="love-title" className="serif-display"><Rich text={love.heading} /></h2>
          </div>
          <ol className="spine mt-[5svh]">
            {love.examples.map((e, i) => (
              <li key={e.lead} {...beat(NIGHT.kind[Math.min(i, NIGHT.kind.length - 1)])} className="kindness">
                <span className="spark" aria-hidden="true" />
                <p className="serif-lead max-w-[34rem] text-ink-2"><span className="text-ink">{e.lead}</span> {e.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section aria-labelledby="why-title" className="passage" data-slots="1.2" {...beat(NIGHT.window)}>
        <h2 id="why-title" className="sr-only">{why.heading}</h2>
        <div className="shell">
          <div className="spine why">
            <p className="serif-lead why-lead max-w-[36ch] text-ink">{bindDashes(why.lead)}</p>
            <div className="prose-serif why-body mt-[4svh] max-w-[40rem] space-y-6">
              {why.body.map((p, i) => <p key={i}><Rich text={p} /></p>)}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
