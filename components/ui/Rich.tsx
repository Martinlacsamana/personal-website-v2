import type { Emphasis, RichText } from "@/content/types";

function Em({ em, text }: { em: Emphasis; text: string }) {
  switch (em) {
    case "strong": return <strong className="font-semibold text-ink">{text}</strong>;
    case "accent": return <em className="not-italic text-accent">{text}</em>;
    case "italic": return <em className="font-serif italic text-ink">{text}</em>;
    case "underline": return <span className="underline-hand text-ink">{text}</span>;
    default: {
      const unknown: never = em;
      return unknown;
    }
  }
}

export function Rich({ text }: { text: RichText }) {
  return text.map((part, i) => (typeof part === "string" ? part : <Em key={i} {...part} />));
}
