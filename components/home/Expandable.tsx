"use client";
import { useId, useState } from "react";
import { Icon } from "@/components/ui/Icon";

const LONG = 180;

/** Collapses long copy on phones. The full text is always in the HTML. */
export function Expandable({ paragraphs }: { paragraphs: string[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const long = paragraphs.join(" ").length > LONG;
  return (
    <div>
      <div id={id} className={`max-w-[60ch] space-y-4 text-ink-2 ${long ? "clamp" : ""}`} data-expanded={open}>
        {paragraphs.map((p) => <p key={p}>{p}</p>)}
      </div>
      {long && (
        <button type="button" className="control -mb-2 md:hidden" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {open ? "Show less" : "Read more"}
          <Icon name="chevron" className={`transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      )}
    </div>
  );
}
