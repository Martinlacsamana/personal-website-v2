import { beat, landing, PHASES, stretch } from "@/components/scene/phases";
import { Arrow } from "@/components/ui/Icon";
import { OutLink } from "@/components/ui/OutLink";
import { site } from "@/content/site";
import { CopyButton } from "./CopyButton";
import { Year } from "./Year";

function Legal() {
  return (
    <>
      <p>© <Year built={new Date().getFullYear()} /> {site.name}. All rights reserved.</p>
      <p>{site.tagline}</p>
      <p className="text-label">{site.credit}</p>
    </>
  );
}

/** The full footer closes the flight; the compact one stays out of the way of a page's finale. */
export function Footer({ arrival = false }: { arrival?: boolean }) {
  const [user, domain] = site.email.split("@");
  const links = (
    <ul className="flex flex-wrap gap-x-6 sm:gap-x-8">
      {site.links.map((l) => (
        <li key={l.href}>
          <OutLink href={l.href} className="link"><span className="link-text">{l.label}</span><Arrow dir="out" /></OutLink>
        </li>
      ))}
    </ul>
  );
  if (!arrival) {
    return (
      <footer id="contact" className="relative bg-night py-6 text-small text-ink-2 before:absolute before:inset-x-0 before:bottom-full before:h-24 before:bg-linear-to-t before:from-night">
        <div className="shell flex flex-col items-center justify-between gap-2 text-center md:flex-row md:text-left">
          {links}
          <p>© <Year built={new Date().getFullYear()} /> {site.name}</p>
        </div>
      </footer>
    );
  }
  return (
    <footer id="contact" className="finale">
      <div className="pin-track" {...stretch(PHASES.coast + 0.02, PHASES.orbit)} aria-hidden="true" />
      <span className="pin-fallback" {...beat(PHASES.orbit)} aria-hidden="true" />
      <div className="finale-stage">
        <div className="shell">
          <h2 className="label">Contact</h2>
          <a href={`mailto:${site.email}`} className="display mt-4 inline-block text-[clamp(1.375rem,0.5rem+3.6vw,3.75rem)] leading-tight transition-colors duration-200 hover:text-accent active:opacity-80">
            {user}<wbr />@{domain}
          </a>
          <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-1">
            {links}
            <CopyButton value={site.email} label="Copy email" />
          </div>
          <div className="mt-8 space-y-1 text-small text-ink-3"><Legal /></div>
        </div>
        <div className="arrival flex-1" {...landing} aria-hidden="true" />
      </div>
    </footer>
  );
}
