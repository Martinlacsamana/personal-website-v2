"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";

/** Collapses long copy on phones. The full text is always in the HTML. */
export function Expandable({ paragraphs, about }: { paragraphs: string[]; about: string }) {
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(() => paragraphs.join(" ").length > 180);
  const body = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    const el = body.current!;
    const check = () => {
      // Only worth a control when more than a line or so is hidden.
      const line = parseFloat(getComputedStyle(el).lineHeight);
      const clamped = innerWidth < 768 && el.scrollHeight > line * 4.5;
      setLong(clamped);
    };
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div>
      <div ref={body} id={id} className="clamp max-w-[60ch] space-y-4 text-ink-2" data-expanded={!long || open}>
        {paragraphs.map((p) => <p key={p}>{p}</p>)}
      </div>
      {long && (
        <button type="button" className="control -mb-2 md:hidden" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {open ? "Show less" : "Read more"}<span className="sr-only"> about {about}</span>
          <Icon name="chevron" className={`transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      )}
    </div>
  );
}
