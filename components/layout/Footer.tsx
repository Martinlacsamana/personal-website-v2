import { beat, gap, PHASES } from "@/components/scene/phases";
import { Arrow } from "@/components/ui/Icon";
import { OutLink } from "@/components/ui/OutLink";
import { site } from "@/content/site";
import { CopyButton } from "./CopyButton";
import { Year } from "./Year";

export function Footer({ arrival = false }: { arrival?: boolean }) {
  const [user, domain] = site.email.split("@");
  return (
    <footer id="contact" className={arrival ? "flex min-h-svh flex-col pt-28" : "border-t border-line bg-night/80 py-20 backdrop-blur-sm"}>
      <div className="shell" {...(arrival ? { "data-clear": "" } : {})}>
        <div>
          <h2 className="label">Contact</h2>
          <a href={`mailto:${site.email}`} className="display mt-4 inline-block text-[clamp(1.375rem,0.5rem+3.6vw,3.75rem)] leading-tight transition-colors duration-200 hover:text-accent active:opacity-80">
            {user}<wbr />@{domain}
          </a>
          <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-2">
            <ul className="flex flex-wrap gap-x-8">
              {site.links.map((l) => (
                <li key={l.href}>
                  <OutLink href={l.href} className="link"><span className="link-text">{l.label}</span><Arrow dir="out" /></OutLink>
                </li>
              ))}
            </ul>
            <CopyButton value={site.email} label="Copy email" />
          </div>
          <div className="mt-10 space-y-1 text-small text-ink-3">
            <p>© <Year built={new Date().getFullYear()} /> {site.name}. All rights reserved.</p>
            <p>{site.tagline}</p>
          </div>
        </div>
      </div>
      {arrival && <div className="min-h-[45svh] flex-1" {...gap} {...beat(PHASES.orbit)} aria-hidden="true" />}
    </footer>
  );
}
