"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";

/** Collapses long copy: most of it on phones and tablets, only the longest on desktop. The full text is always in the HTML. */
export function Expandable({ paragraphs, about }: { paragraphs: string[]; about: string }) {
  const length = paragraphs.join(" ").length;
  const lengthy = length > 400;
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(length > 180);
  const body = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    const el = body.current!;
    const check = () => {
      if (!el.clientWidth) return;
      // Only worth a control when more than a line or so is hidden.
      const style = getComputedStyle(el);
      const lines = Number(style.getPropertyValue("--lines"));
      const tall = el.scrollHeight > parseFloat(style.lineHeight) * (lines + 1.5);
      setLong(tall && (innerWidth < 1100 || lengthy));
    };
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [lengthy]);

  return (
    <div>
      <div ref={body} id={id} className="clamp max-w-[60ch] space-y-4 text-ink-2" data-expanded={!long || open} data-lengthy={lengthy || undefined}>
        {paragraphs.map((p) => <p key={p}>{p}</p>)}
      </div>
      {long && (
        <button type="button" className={`control -mb-2 ${lengthy ? "" : "lane:hidden"}`} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {open ? "Show less" : "Read more"}<span className="sr-only"> about {about}</span>
          <Icon name="chevron" className={`transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      )}
    </div>
  );
}
