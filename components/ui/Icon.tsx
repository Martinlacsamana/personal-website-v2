const PATHS = {
  out: "M5 11 11 5M6 5h5v5",
  down: "M8 3v10M4 9l4 4 4-4",
  right: "M3 8h10M9 4l4 4-4 4",
  chevron: "m4.5 6.5 3.5 3.5 3.5-3.5",
  copy: "M6 6h7v7H6zM10 6V3H3v7h3",
  check: "m3.5 8.5 3 3 6-7",
  close: "m4 4 8 8M12 4l-8 8",
  menu: "M2.5 5.5h11M2.5 10.5h11",
  play: "M5 3.5v9l7-4.5z",
  motion: "M1.5 8c1.5-4 3.5-4 5 0s3.5 4 5 0c.8-2 1.8-2.8 3-2.6",
  still: "M1.5 8h13",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" width="1em" height="1em" fill={name === "play" ? "currentColor" : "none"} stroke="currentColor"
      strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path d={PATHS[name]} />
    </svg>
  );
}

export function Arrow({ dir }: { dir: "out" | "down" | "right" }) {
  return <Icon name={dir} className={`arrow arrow-${dir}`} />;
}
