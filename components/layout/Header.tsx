"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ExternalLink } from "@/content/types";
import type { NavItem } from "@/lib/nav";
import { shotFor } from "@/lib/routes";
import { AudioButton, type Track } from "./AudioButton";
import { LinksMenu } from "./LinksMenu";
import { MobileMenu } from "./MobileMenu";
import { MotionToggle } from "./MotionToggle";
import { useScrollState } from "./useScrollState";

type Props = { name: string; sections: NavItem[]; links: ExternalLink[]; track: Track };

export function Header({ name, sections, links, track }: Props) {
  const path = usePathname();
  const home = path === "/";
  const { scrolled, deep, active } = useScrollState(home ? sections.map((s) => s.id) : []);
  const shot = shotFor(path);
  if (!shot) return null;
  const lost = shot === "lost";

  const toTop = (href: string) => () => { if (path === href) scrollTo({ top: 0 }); };
  const sectionHref = (id: string) => (home ? `#${id}` : `/#${id}`);
  const hideName = home && !deep;

  return (
    <header className="header" data-scrolled={scrolled}>
      <div className="shell flex h-(--header) items-center gap-6 lg:gap-10">
        <Link href="/" onNavigate={toTop("/")} aria-label={`${name}, home`}
          className="wordmark control mr-auto" data-hidden={hideName}>
          {name}
        </Link>
        {lost ? <MotionToggle compact /> : <>
          <nav aria-label="Main" className="hidden items-center gap-7 md:flex">
            <ul className="flex items-center gap-7">
              {sections.map((s) => (
                <li key={s.id}>
                  <Link href={sectionHref(s.id)} className="control nav-link" aria-current={active === s.id ? "location" : undefined}>{s.label}</Link>
                </li>
              ))}
              <li>
                <Link href="/background" onNavigate={toTop("/background")} className="control nav-link" aria-current={path === "/background" ? "page" : undefined}>About Me</Link>
              </li>
            </ul>
            <LinksMenu links={links} />
          </nav>
          <div className="flex items-center gap-4">
            {!home && <MotionToggle compact className="max-md:hidden" />}
            <AudioButton track={track} />
            <MobileMenu links={links} track={track} pages={[
              ...(home ? [] : [{ href: "/", label: "Home" }]),
              ...sections.map((s) => ({ href: sectionHref(s.id), label: s.label })),
              { href: "/background", label: "About Me", current: path === "/background" },
            ]} />
          </div>
        </>}
      </div>
    </header>
  );
}
