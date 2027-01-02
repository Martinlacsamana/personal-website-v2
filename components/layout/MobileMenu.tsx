"use client";
import { useEffect, useRef, useState } from "react";
import { sceneStore } from "@/components/scene/store";
import { Icon } from "@/components/ui/Icon";
import { OutLink } from "@/components/ui/OutLink";
import type { ExternalLink } from "@/content/types";
import { AudioButton, type Track } from "./AudioButton";
import { MotionToggle } from "./MotionToggle";
import { NavLink } from "./NavLink";

export type PageLink = { href: string; label: string; current?: boolean };

export function MobileMenu({ pages, links, track }: { pages: PageLink[]; links: ExternalLink[]; track: Track }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => dialog.current?.close();

  useEffect(() => {
    if (!open) return;
    const wide = matchMedia("(min-width: 48rem)");
    const onWide = () => { if (wide.matches) dialog.current?.close(); };
    wide.addEventListener("change", onWide);
    sceneStore.set({ hidden: true });
    return () => {
      wide.removeEventListener("change", onWide);
      sceneStore.set({ hidden: false });
    };
  }, [open]);

  return (
    <>
      <button type="button" className="control md:hidden" aria-haspopup="dialog" aria-expanded={open}
        onClick={(e) => {
          dialog.current?.showModal();
          // After a tap, focus the sheet itself so no control shows a focus ring.
          if (e.detail > 0) dialog.current?.focus();
          setOpen(true);
        }}>
        <span className="max-[22.5rem]:sr-only">Menu</span> <Icon name="menu" />
      </button>
      <dialog ref={dialog} tabIndex={-1} className="sheet outline-none" aria-label="Menu" onClose={() => setOpen(false)}>
        <div className="shell flex min-h-full flex-col pb-8">
          <div className="flex h-(--header) items-center justify-end">
            <button type="button" className="control" onClick={close}>Close <Icon name="close" /></button>
          </div>
          <nav aria-label="Main" className="mt-8">
            <ul>
              {pages.map((p) => (
                <li key={p.href} className="border-b border-line">
                  <NavLink href={p.href} current={p.current} dismiss={close}
                    className="display flex items-center justify-between py-4 text-[2rem] leading-tight text-ink-2 transition-colors hover:text-ink active:opacity-80 aria-[current]:text-ink">
                    {p.label}
                    <Icon name="right" className="text-xl text-ink-3" />
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <ul className="mt-8 flex flex-wrap gap-x-6">
            {links.map((l) => (
              <li key={l.href}><OutLink href={l.href} className="control">{l.label}<Icon name="out" /></OutLink></li>
            ))}
          </ul>
          <div className="mt-auto flex flex-col items-start gap-2 pt-10">
            <AudioButton track={track} showTitle="always" />
            <MotionToggle />
          </div>
        </div>
      </dialog>
    </>
  );
}
