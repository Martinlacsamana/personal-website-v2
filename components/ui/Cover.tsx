/** Default cover for work that has no image. */
export function Cover() {
  return (
    <svg viewBox="0 0 600 400" fill="none" stroke="currentColor" strokeWidth={1.25} aria-hidden="true" className="frame-media absolute inset-0 size-full">
      <circle cx={300} cy={200} r={46} />
      <ellipse cx={300} cy={200} rx={170} ry={60} transform="rotate(-18 300 200)" opacity={0.6} />
      <ellipse cx={300} cy={200} rx={120} ry={100} transform="rotate(30 300 200)" opacity={0.3} />
      <circle cx={440} cy={130} r={6} fill="var(--color-accent)" stroke="none" />
    </svg>
  );
}
