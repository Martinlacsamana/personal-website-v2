export function Stack({ items }: { items?: string[] }) {
  if (!items?.length) return null;
  return (
    <ul aria-label="Tech stack" className="stack text-small text-ink-3">
      {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
  );
}
