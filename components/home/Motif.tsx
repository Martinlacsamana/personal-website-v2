import type { CSSProperties, ReactNode } from "react";
import type { Motif as Name } from "@/content/accomplishments";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const at = (i: number) => ({ "--i": i }) as CSSProperties;
const r1 = (n: number) => Math.round(n * 10) / 10;
const polar = (cx: number, cy: number, r: number, a: number) => [r1(cx + Math.cos(a) * r), r1(cy + Math.sin(a) * r)];

const STARS = [[60, 150], [120, 80], [190, 120], [230, 50], [300, 90], [350, 40], [340, 160], [260, 180], [150, 190]];
const LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [6, 7], [7, 2], [7, 8], [8, 0], [2, 4], [1, 3]];
const TRACE = "M30 170 C90 160 110 70 170 80 S250 160 300 110 S350 60 380 70";
const RALLY = "M70 150 Q140 20 230 140 Q280 70 340 120";

const ART: Record<Name, () => ReactNode> = {
  // Rows of seats fanning out from one speaker.
  audience: () => <>
    {range(6).map((row) => range(5 + row * 2).map((i, _, all) => {
      const [x, y] = polar(200, 30, 50 + row * 34, Math.PI * (0.12 + (0.76 * i) / (all.length - 1)));
      return <circle key={`${row}-${i}`} cx={x} cy={y} r={3.2} className="m-dot m-pulse" style={at(row)} />;
    }))}
    <circle cx={200} cy={30} r={9} className="m-dot" />
  </>,
  // A court in perspective with a rally arcing over the net.
  court: () => <>
    <path d="M110 90H290L370 220H30Z M130 90L70 220 M270 90L330 220 M117 118H283 M93 180H307 M200 118V180" className="m-faint" />
    <path d="M92 146H308 M92 146V132 M308 146V132 M92 134Q200 140 308 134" />
    <path d={RALLY} className="m-faint" strokeDasharray="3 6" />
    <circle r={7} className="m-dot m-ball" style={{ offsetPath: `path("${RALLY}")` }} />
  </>,
  // A bowl with warmth rising from it.
  table: () => <>
    <path d="M120 130H280A80 70 0 0 1 120 130Z" className="m-fill" />
    <path d="M120 130H280A80 70 0 0 1 120 130Z M170 205H230 M80 215H320" />
    {[160, 200, 240].map((x, i) => <path key={x} d={`M${x} 110c-14-16 14-26 0-42s14-26 0-42`} pathLength={1} className="m-rise" style={at(i)} />)}
  </>,
  // People joined into one network.
  constellation: () => <>
    {LINKS.map(([a, b], i) => <path key={i} d={`M${STARS[a]}L${STARS[b]}`} className="m-faint" />)}
    {STARS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 2 ? 7 : 4.5} className="m-dot m-pulse" style={at(i % 5)} />)}
  </>,
  // Repeated measurements that land on the same curve.
  traces: () => <>
    <path d="M30 30V200H380" className="m-faint" />
    {[0, 6, -6].map((d, i) => <g key={d} transform={`translate(0 ${d})`} opacity={1 - i * 0.3}><path d={TRACE} className="m-faint" /><path d={TRACE} pathLength={1} className="m-draw" style={at(i)} /></g>)}
    {[[100, 132], [170, 80], [250, 134], [320, 92]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={4} className="m-dot" />)}
  </>,
  // Petals opening from a shared center.
  bloom: () => <g className="m-turn">
    {range(12).map((i) => <ellipse key={i} cx={200} cy={70} rx={22} ry={50} transform={`rotate(${i * 30} 200 120)`} className={i % 2 ? "m-faint" : undefined} />)}
    <circle cx={200} cy={120} r={10} className="m-dot" />
  </g>,
  // A laurel wreath.
  laurel: () => <>
    {[-1, 1].map((side) => <g key={side} transform={side > 0 ? "translate(400 0) scale(-1 1)" : undefined}>
      <path d="M190 205A90 90 0 0 1 140 45" className="m-faint" />
      {range(8).map((i) => {
        const a = Math.PI * (0.58 + i * 0.09);
        const [x, y] = polar(200, 116, 90, a);
        return <ellipse key={i} cx={x} cy={y} rx={15} ry={6} transform={`rotate(${r1((a * 180) / Math.PI + (i % 2 ? 60 : 120))} ${x} ${y})`} className="m-dot m-pulse" style={at(i)} />;
      })}
    </g>)}
    <path d="M200 85l9 20 22 2-17 14 5 22-19-12-19 12 5-22-17-14 22-2Z" className="m-fill" />
  </>,
  // Frames of live video with a tracking box.
  frames: () => <>
    {range(3).map((i) => <rect key={i} x={70 + i * 40} y={40 + i * 22} width={180} height={110} rx={8} className={i < 2 ? "m-faint" : "m-fill"} />)}
    <g className="m-track">
      <path d="M190 112V100h12 M238 100h12v12 M250 140v12h-12 M202 152h-12v-12" />
      <circle cx={220} cy={126} r={8} className="m-dot" />
    </g>
    <circle cx={312} cy={100} r={5} className="m-dot m-pulse" />
  </>,
  // Spotlights crossing over a dance floor.
  stage: () => <>
    {[[110, 1], [290, -1]].map(([x, d], i) => <g key={x} className="m-sweep" style={{ ...at(i), transformOrigin: `${x}px 20px` }}>
      <path d={`M${x} 20L${x + d * 150} 200H${x + d * 50}Z`} className="m-fill" stroke="none" />
    </g>)}
    {[110, 290].map((x) => <rect key={x} x={x - 12} y={10} width={24} height={14} rx={4} className="m-dot" />)}
    {range(8).map((i) => <rect key={i} x={84 + i * 30} y={204} width={24} height={10} rx={2} className="m-dot m-pulse" style={at(i % 3)} />)}
    <g className="m-bob" style={at(1)}><path d="M112 160v-36l22-7v36" /><circle cx={106} cy={162} r={7} className="m-dot" /><circle cx={128} cy={155} r={7} className="m-dot" /></g>
    <g className="m-bob" style={at(0)}><path d="M280 150v-36l22-7v36" /><circle cx={274} cy={152} r={7} className="m-dot" /><circle cx={296} cy={145} r={7} className="m-dot" /></g>
  </>,
  // A microphone over an open book, with sound on either side.
  mic: () => <>
    <rect x={180} y={30} width={40} height={76} rx={20} className="m-fill" />
    <path d="M166 84a34 34 0 0 0 68 0 M200 118v30 M184 148h32" />
    {[1, 2, 3].map((i) => <g key={i} className="m-pulse" style={at(i)}>
      <path d={`M${160 - i * 20} ${50 - i * 6}q${-14} ${26 + i * 6} 0 ${52 + i * 12}`} />
      <path d={`M${240 + i * 20} ${50 - i * 6}q14 ${26 + i * 6} 0 ${52 + i * 12}`} />
    </g>)}
    <path d="M200 180c-25-14-60-14-90-6v40c30-8 65-8 90 6 25-14 60-14 90-6v-40c-30-8-65-8-90 6Zm0 0v40" className="m-faint" />
  </>,
  // A house with two small helpers inside.
  home: () => <>
    <path d="M110 115L200 40l90 75 M130 100v105h140V100" className="m-faint" />
    {[170, 230].map((x, i) => <g key={x} className="m-bob" style={at(i)}>
      <rect x={x - 20} y={135} width={40} height={34} rx={12} className="m-fill" />
      <circle cx={x - 7} cy={152} r={3.5} className="m-dot" /><circle cx={x + 7} cy={152} r={3.5} className="m-dot" />
      <path d={`M${x} 135v-12`} /><circle cx={x} cy={120} r={3} className="m-dot" />
    </g>)}
  </>,
};

export function Motif({ name }: { name: Name }) {
  return (
    <div className="motif" data-motif={name} aria-hidden="true">
      <svg viewBox="0 0 400 240" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">{ART[name]()}</svg>
    </div>
  );
}
