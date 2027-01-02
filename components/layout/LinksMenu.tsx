"use client";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { OutLink } from "@/components/ui/OutLink";
import type { ExternalLink } from "@/content/types";

export function LinksMenu({ links }: { links: ExternalLink[] }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const items = () => [...(root.current?.querySelectorAll<HTMLAnchorElement>("a") ?? [])];
  const focusItem = (i: number) => {
    const list = items();
    list[(i + list.length) % list.length]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const i = items().indexOf(document.activeElement as HTMLAnchorElement);
    if (e.key === "Escape" && open) {
      setOpen(false);
      button.current?.focus();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      if (!open) {
        setOpen(true);
        requestAnimationFrame(() => focusItem(step > 0 ? 0 : -1));
      } else focusItem(i < 0 && step < 0 ? -1 : i + step);
    }
  };

  return (
    <div ref={root} className="relative" onKeyDown={onKeyDown}
      onBlur={(e) => { if (e.relatedTarget && !root.current?.contains(e.relatedTarget)) setOpen(false); }}>
      <button ref={button} type="button" className="control gap-1" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        Links
        <Icon name="chevron" className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      <ul id={id} className="menu" data-open={open} inert={!open}>
        {links.map((l) => (
          <li key={l.href}>
            <OutLink href={l.href} onClick={() => { button.current?.focus(); setOpen(false); }}>
              {l.label}
              <Icon name="out" className="text-ink-3" />
            </OutLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
