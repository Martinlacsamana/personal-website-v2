"use client";
import { useEffect, useRef, useState } from "react";
import { sceneStore } from "@/components/scene/store";
import { Arrow, Icon } from "@/components/ui/Icon";
import { Media } from "@/components/ui/Media";
import { Stack } from "@/components/ui/Stack";
import type { Project } from "@/content/projects";
import { ProjectLinks } from "./ProjectLinks";
import { ordinal, ProjectView } from "./ProjectView";

/** An index of projects beside a preview on wide screens, and a swipeable row on phones. Each opens in full. */
export function Gallery({ label, projects }: { label: string; projects: Project[] }) {
  const row = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const count = projects.length;

  useEffect(() => {
    const el = row.current!;
    const update = () => {
      const items = [...el.children] as HTMLElement[];
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0) return;
      const step = items[1] ? items[1].offsetLeft - items[0].offsetLeft : el.clientWidth;
      setActive(el.scrollLeft >= max - 4 ? items.length - 1 : Math.round(el.scrollLeft / step));
    };
    el.addEventListener("scroll", update, { passive: true });
    return () => el.removeEventListener("scroll", update);
  }, []);

  const go = (i: number) => {
    const el = row.current!;
    const items = el.children as HTMLCollectionOf<HTMLElement>;
    if (!items[i]) return;
    const calm = sceneStore.get().paused || matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: items[i].offsetLeft - items[0].offsetLeft, behavior: calm ? "auto" : "smooth" });
  };
  const preview = (i: number) => { if (matchMedia("(min-width: 48rem)").matches) setActive(i); };
  const show = (i: number | null) => {
    setOpen(i);
    if (i === null) return;
    setActive(i);
    go(i);
  };

  return (
    <div className="manifest">
      {count > 1 && (
        <div className="mb-4 flex items-center justify-between md:hidden">
          <p className="label tabular-nums" aria-live="polite">{active + 1} / {count}</p>
          <div className="flex gap-1" aria-hidden="true">
            {projects.map((p, i) => <span key={p.id} className={`h-1 rounded-full transition-all duration-300 ${i === active ? "w-5 bg-accent" : "w-1.5 bg-line-strong"}`} />)}
          </div>
          <div className="-mr-3 flex">
            <button type="button" className="control" aria-label="Previous project" aria-disabled={active === 0} onClick={() => go(active - 1)}><Icon name="right" className="rotate-180" /></button>
            <button type="button" className="control" aria-label="Next project" aria-disabled={active === count - 1} onClick={() => go(active + 1)}><Icon name="right" /></button>
          </div>
        </div>
      )}
      <ul ref={row} className="gallery" aria-label={label}>
        {projects.map((p, i) => (
          <li key={p.id} data-active={i === active || undefined} onPointerEnter={(e) => e.pointerType === "mouse" && preview(i)} onFocus={() => preview(i)}>
            <article className="entry">
              <div className="md:hidden"><Media image={p.image} sizes="85vw" className="aspect-[4/3]" /></div>
              <h3 className="entry-title">
                <button type="button" aria-haspopup="dialog" onClick={() => setOpen(i)}>
                  <span className="entry-number label tabular-nums" aria-hidden="true">{ordinal(i)}</span>
                  <span className="entry-name">{p.title}</span>
                  <Icon name="right" className="entry-go" />
                </button>
              </h3>
              <p className="entry-text text-ink-2">{p.description}</p>
              <div className="relative z-[1] md:hidden"><ProjectLinks project={p} /></div>
            </article>
          </li>
        ))}
      </ul>
      <div className="preview">
        <div aria-hidden="true" className="preview-cover group cursor-pointer" onClick={() => setOpen(active)}>
          {projects.map((p, i) => (
            <div key={p.id} className="preview-slide" data-on={i === active || undefined}>
              <Media image={p.image} sizes="(min-width: 768px) 40vw, 1px" className="size-full" />
            </div>
          ))}
        </div>
        <div className="preview-copy">
          {projects.map((p, i) => (
            <div key={p.id} data-on={i === active || undefined} inert={i !== active}>
              <p className="line-clamp-4 text-ink-2" aria-hidden="true">{p.description}</p>
              <div className="mt-3"><Stack items={p.stack} /></div>
              <div className="mt-2 flex flex-wrap items-center gap-x-6">
                <button type="button" className="link text-small text-accent" aria-haspopup="dialog" onClick={() => setOpen(i)}>
                  <span className="link-text">{p.gallery?.length ? "See screenshots" : "Open project"}</span>
                  <span className="sr-only">: {p.title}</span>
                  <Arrow dir="right" />
                </button>
                <ProjectLinks project={p} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <ProjectView projects={projects} index={open} onChange={show} />
    </div>
  );
}
