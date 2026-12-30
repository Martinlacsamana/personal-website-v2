"use client";
import { useEffect, useRef, useState } from "react";

type Item = { id: string; company: string; start: number };

/** A sticky track of stops above the roles. The fill reaches each stop as its role comes into view. */
export function ExperienceIndex({ items }: { items: Item[] }) {
  const [active, setActive] = useState(0);
  const fill = useRef<HTMLSpanElement>(null);
  const last = Math.max(1, items.length - 1);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const tops = items.map((i) => document.getElementById(i.id)?.getBoundingClientRect().top ?? Infinity);
      const mark = innerHeight * 0.45;
      let idx = 0;
      tops.forEach((t, i) => { if (t <= mark) idx = i; });
      setActive(idx);
      const next = tops[idx + 1];
      const within = next === undefined ? 0 : Math.min(1, Math.max(0, (mark - tops[idx]) / (next - tops[idx])));
      if (fill.current) fill.current.style.scale = `${(idx + within) / last} 1`;
    };
    const onScroll = () => { raf ||= requestAnimationFrame(update); };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", onScroll); };
  }, [items, last]);

  return (
    <nav aria-label="Roles" className="role-index">
      <p className="w-56 shrink-0 truncate text-small text-ink" aria-hidden="true">{items[active]?.company}</p>
      <div className="relative flex-1">
        <span className="absolute inset-x-0 top-1/2 h-px bg-line-strong" aria-hidden="true">
          <span ref={fill} className="absolute inset-0 origin-left scale-x-0 bg-accent" />
        </span>
        <ol className="relative h-10">
          {items.map((i, n) => (
            <li key={i.id} className="absolute top-0 -translate-x-1/2" style={{ left: `${(n / last) * 100}%` }}>
              <a href={`#${i.id}`} aria-current={active === n ? "location" : undefined} title={`${i.company}, ${i.start}`}
                className="group/stop grid size-10 place-items-center">
                <span className={`block size-2 rounded-full transition-[scale,background-color] duration-200 group-hover/stop:scale-150 ${n <= active ? "bg-accent" : "bg-ink-3"} ${n === active ? "scale-150" : ""}`} />
                <span className="sr-only">{i.company}, {i.start}</span>
              </a>
            </li>
          ))}
        </ol>
      </div>
      <p className="w-10 shrink-0 text-right font-mono text-label text-ink-2 tabular-nums" aria-hidden="true">{items[active]?.start}</p>
    </nav>
  );
}
