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
      <p>{site.credit}</p>
    </>
  );
}

/** The full footer closes the flight; the compact one stays out of the way of a page's finale. */
export function Footer({ arrival = false }: { arrival?: boolean }) {
  const [user, domain] = site.email.split("@");
  // The full footer already shows the address.
  const links = (
    <ul className="flex flex-wrap gap-x-6 sm:gap-x-8">
      {(arrival ? site.links.filter((l) => !l.href.startsWith("mailto:")) : site.links).map((l) => (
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
          <h2 className="finale-invite">{site.invite}</h2>
          <div className="finale-mail">
            <a href={`mailto:${site.email}`} aria-label={site.email} className="display transition-colors duration-200 hover:text-accent active:opacity-80">
              {user}<wbr /><span>@{domain}</span>
            </a>
            <CopyButton value={site.email} label="Copy email" />
          </div>
          <div className="finale-foot">{links}</div>
        </div>
        <div className="arrival flex-1" {...landing} aria-hidden="true" />
        <div className="finale-legal"><div className="shell"><Legal /></div></div>
      </div>
    </footer>
  );
}
