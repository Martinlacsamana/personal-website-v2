"use client";
import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";

/** A swipeable row with controls on phones; a plain grid above that. */
export function Gallery({ label, children }: { label: string; children: ReactNode }) {
  const row = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const count = Children.count(children);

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
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: items[i].offsetLeft - items[0].offsetLeft, behavior: calm ? "auto" : "smooth" });
  };

  return (
    <div>
      {count > 1 && (
        <div className="mb-4 flex items-center justify-between md:hidden">
          <p className="label tabular-nums" aria-live="polite">{active + 1} / {count}</p>
          <div className="flex gap-1" aria-hidden="true">
            {Array.from({ length: count }, (_, i) => <span key={i} className={`h-1 rounded-full transition-all duration-300 ${i === active ? "w-5 bg-accent" : "w-1.5 bg-line-strong"}`} />)}
          </div>
          <div className="-mr-3 flex">
            <button type="button" className="control" aria-label="Previous project" disabled={active === 0} onClick={() => go(active - 1)}><Icon name="right" className="rotate-180" /></button>
            <button type="button" className="control" aria-label="Next project" disabled={active === count - 1} onClick={() => go(active + 1)}><Icon name="right" /></button>
          </div>
        </div>
      )}
      <ul ref={row} className="gallery" aria-label={label}>{children}</ul>
    </div>
  );
}
