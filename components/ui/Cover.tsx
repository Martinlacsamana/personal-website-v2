import type { CoverArt } from "@/content/types";

const W = 600, H = 400;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const r1 = (n: number) => Math.round(n * 10) / 10;

function Waveform() {
  const bars = range(64).map((i) => {
    const t = i / 63;
    const env = Math.sin(Math.PI * t) ** 1.5 * (0.55 + 0.45 * Math.sin(t * 11));
    return { x: r1(110 + i * 6), h: r1(4 + env * (60 + 50 * Math.abs(Math.sin(i * 1.7)))) };
  });
  return (
    <>
      {range(3).map((i) => <circle key={i} cx={300} cy={200} r={90 + i * 45} opacity={0.35 - i * 0.1} />)}
      {bars.map((b, i) => (
        <line key={i} x1={b.x} x2={b.x} y1={200 - b.h} y2={200 + b.h} strokeWidth={1.5} strokeLinecap="round"
          stroke={i > 28 && i < 36 ? "var(--color-accent)" : undefined} />
      ))}
    </>
  );
}

function Chat() {
  return (
    <g strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round">
      <path d="M130 90h230a14 14 0 0 1 14 14v86a14 14 0 0 1-14 14H170l-30 26v-26h-10a14 14 0 0 1-14-14v-86a14 14 0 0 1 14-14z" />
      <path d="M170 128l-18 19 18 19M214 128l18 19-18 19M200 122l-16 50" stroke="var(--color-accent)" strokeWidth={1.75} />
      <path d="M262 134h80M262 150h60M262 166h70" opacity={0.5} />
      <path d="M260 236h210a14 14 0 0 1 14 14v50a14 14 0 0 1-14 14h-10v24l-28-24H260a14 14 0 0 1-14-14v-50a14 14 0 0 1 14-14z" opacity={0.8} />
      <path d="M276 266h150M276 284h100" opacity={0.5} />
      <path d="M446 276l8 8 14-16" stroke="var(--color-accent)" strokeWidth={1.75} />
    </g>
  );
}

function Commits() {
  const cols = 26, rows = 7;
  return (
    <g>
      {range(cols * rows).map((i) => {
        const c = Math.floor(i / rows), r = i % rows;
        const v = (Math.sin(i * 12.9898) * 43758.5453) % 1;
        const a = Math.abs(v) * (0.4 + 0.6 * Math.sin((c / cols) * Math.PI));
        return <rect key={i} x={92 + c * 16} y={110 + r * 16} width={11} height={11} rx={2} fill="currentColor" fillOpacity={r1(a * 0.8 * 10) / 10} strokeOpacity={0.25} />;
      })}
      <path d="M92 290h416M180 290c30 0 30-40 60-40h120c30 0 30 40 60 40" strokeWidth={1.25} transform="translate(0 20)" />
      {[120, 180, 260, 340, 420, 480].map((x) => <circle key={x} cx={x} cy={310} r={5} fill="var(--color-mat)" strokeWidth={1.25} />)}
      {[270, 330].map((x) => <circle key={x} cx={x} cy={270} r={5} fill="var(--color-mat)" stroke="var(--color-accent)" strokeWidth={1.5} />)}
    </g>
  );
}

function Orbit() {
  return (
    <g strokeWidth={1.25}>
      <circle cx={300} cy={200} r={46} />
      <ellipse cx={300} cy={200} rx={170} ry={60} transform="rotate(-18 300 200)" opacity={0.6} />
      <ellipse cx={300} cy={200} rx={120} ry={100} transform="rotate(30 300 200)" opacity={0.3} />
      <circle cx={440} cy={130} r={6} fill="var(--color-accent)" stroke="none" />
    </g>
  );
}

function Art({ art }: { art: CoverArt }) {
  switch (art) {
    case "waveform": return <Waveform />;
    case "chat": return <Chat />;
    case "commits": return <Commits />;
    case "orbit": return <Orbit />;
    default: {
      const unknown: never = art;
      return unknown;
    }
  }
}

export function Cover({ art }: { art: CoverArt }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" fill="none" stroke="currentColor" aria-hidden="true"
      className="frame-media absolute inset-0 size-full">
      <Art art={art} />
    </svg>
  );
}
