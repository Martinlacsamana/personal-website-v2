import type { Emphasis, RichText } from "@/content/types";

function Em({ em, text }: { em: Emphasis; text: string }) {
  switch (em) {
    case "strong": return <strong className="font-semibold text-ink">{text}</strong>;
    case "accent": return <em className="not-italic text-accent">{text}</em>;
    case "italic": return <em className="font-serif italic text-ink">{text}</em>;
    case "underline": return (
      <span className="relative inline-block whitespace-nowrap text-ink">
        <span className="jitter">{text}</span>
        <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" className="absolute -bottom-[0.12em] left-0 h-[0.25em] w-full overflow-visible">
          <path d="M1 5.5C20 2 45 6.5 62 4S90 2.5 99 4.5" fill="none" stroke="var(--color-accent)" strokeWidth="1.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
      </span>
    );
    default: {
      const unknown: never = em;
      return unknown;
    }
  }
}

/** Binds each em dash to the word before it, so no line starts with one. */
export const bindDashes = (text: string) => text.replace(/ —/g, "\u00a0—");

export function Rich({ text }: { text: RichText }) {
  return text.map((part, i) => (typeof part === "string" ? bindDashes(part) : <Em key={i} em={part.em} text={bindDashes(part.text)} />));
}
