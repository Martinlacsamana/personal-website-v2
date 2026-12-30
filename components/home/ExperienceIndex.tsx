"use client";
import { useEffect, useRef, useState } from "react";

type Item = { id: string; company: string; start: number };

/** A sticky track of years above the roles, filling in as the reader moves through them. */
export function ExperienceIndex({ items }: { items: Item[] }) {
  const [active, setActive] = useState(0);
  const fill = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const rects = items.map((i) => document.getElementById(i.id)?.getBoundingClientRect());
      const mark = innerHeight * 0.5;
      let idx = 0;
      rects.forEach((r, i) => { if (r && r.top <= mark) idx = i; });
      setActive(idx);
      const r = rects[idx];
      const within = r ? Math.min(1, Math.max(0, (mark - r.top) / r.height)) : 0;
      if (fill.current) fill.current.style.scale = `${(idx + within) / items.length} 1`;
    };
    const onScroll = () => { raf ||= requestAnimationFrame(update); };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", onScroll); };
  }, [items]);

  return (
    <nav aria-label="Roles" className="role-index">
      <ol className="flex items-center">
        {items.map((i, n) => (
          <li key={i.id} className="min-w-0">
            <a href={`#${i.id}`} aria-current={active === n ? "location" : undefined} title={i.company}
              className="flex min-h-11 items-center gap-2 pr-6 text-ink-3 transition-colors hover:text-ink active:opacity-80 aria-[current]:text-ink">
              <span className="font-mono text-label">{i.start}</span>
              <span className={active === n ? "truncate text-small" : "sr-only"}>{i.company}</span>
            </a>
          </li>
        ))}
      </ol>
      <span className="absolute inset-x-0 bottom-0 h-px bg-line" aria-hidden="true">
        <span ref={fill} className="absolute inset-0 origin-left scale-x-0 bg-accent" />
      </span>
    </nav>
  );
}
