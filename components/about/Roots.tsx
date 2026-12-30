import { beat } from "@/components/scene/phases";
import { Rich } from "@/components/ui/Rich";
import { about } from "@/content/about";
import { Photo } from "./Photo";

export function Roots() {
  const { roots, mission } = about;
  return (
    <>
      <section aria-labelledby="roots-title" className="shell grid items-start gap-10 pb-(--section) md:grid-cols-12 md:gap-6">
        <div data-reveal className="md:col-span-5">
          <h2 id="roots-title" className="heading mb-8"><Rich text={roots.heading} /></h2>
          <div className="prose-serif space-y-6">
            {roots.body.map((p, i) => <p key={i}><Rich text={p} /></p>)}
          </div>
        </div>
        <div data-reveal className="-mx-(--gutter) md:col-span-6 md:col-start-7 md:mx-0 md:mt-32">
          <Photo photo={roots.photo} sizes="(min-width: 768px) 50vw, 100vw" className="max-md:rounded-none" />
        </div>
      </section>
      <section aria-label="Mission" className="shell">
        <div data-reveal className="-mx-(--gutter) md:mx-auto md:max-w-5xl">
          <Photo photo={mission.photo} sizes="(min-width: 1100px) 1024px, 100vw" className="max-md:rounded-none" />
        </div>
        <figure className="flex min-h-[62svh] items-start justify-center pt-[16svh] pb-[30svh] text-center" {...beat(1)} data-clear="">
          <blockquote data-reveal className="max-w-[26ch] font-serif text-[clamp(1.875rem,1.3rem+2vw,3rem)] leading-[1.2] text-balance">
            <p>“{mission.quote}”</p>
          </blockquote>
        </figure>
      </section>
    </>
  );
}
