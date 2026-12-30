export function Stack({ items }: { items?: string[] }) {
  if (!items?.length) return null;
  return (
    <ul aria-label="Tech stack" className="flex flex-wrap gap-x-2 text-small text-ink-3">
      {items.map((item, i) => (
        <li key={item} className="whitespace-nowrap">
          {item}
          {i < items.length - 1 && <span aria-hidden="true" className="ml-2">·</span>}
        </li>
      ))}
    </ul>
  );
}
