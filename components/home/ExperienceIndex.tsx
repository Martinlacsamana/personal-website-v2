"use client";
import { useEffect, useRef, useState } from "react";

type Item = { id: string; company: string; start: number };

export function ExperienceIndex({ items }: { items: Item[] }) {
  const [active, setActive] = useState(items[0]?.id);
  const fill = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const rects = items.map((i) => document.getElementById(i.id)?.getBoundingClientRect());
      const mark = innerHeight * 0.45;
      let idx = 0;
      rects.forEach((r, i) => { if (r && r.top <= mark) idx = i; });
      setActive(items[idx].id);
      const r = rects[idx];
      const within = r ? Math.min(1, Math.max(0, (mark - r.top) / r.height)) : 0;
      if (fill.current) fill.current.style.scale = `1 ${(idx + within) / items.length}`;
    };
    const onScroll = () => { raf ||= requestAnimationFrame(update); };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", onScroll); };
  }, [items]);

  return (
    <nav aria-label="Roles" className="sticky top-32 hidden self-start lg:block">
      <span className="absolute inset-y-0 left-0 w-px bg-line" aria-hidden="true">
        <span ref={fill} className="absolute inset-0 origin-top scale-y-0 bg-accent" />
      </span>
      <ol>
        {items.map((i) => (
          <li key={i.id}>
            <a href={`#${i.id}`} aria-current={active === i.id ? "location" : undefined}
              className="grid grid-cols-[3rem_1fr] items-baseline gap-2 py-2 pl-5 text-small text-ink-3 transition-colors hover:text-ink active:opacity-80 aria-[current]:text-ink">
              <span className="font-mono text-label">{i.start}</span>
              {i.company}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
