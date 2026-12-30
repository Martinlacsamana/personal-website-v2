import { coverageAt, measure, progressAt, type Layout } from "../measure";
import { PHASES, type ShotName } from "../phases";
import { flightProgress, sceneStore } from "../store";
import { direct, type Input, type Stage } from "./director";
import { clamp, smooth } from "./math";
import { createRenderer, type Quality, type Renderer } from "./renderer";

type Tier = Quality & { pixels: number };
const TIERS: Tier[] = [
  { pixels: 0.45e6, skyScale: 0.7, smokeScale: 0.4, steps: 18, bloomLevels: 4 },
  { pixels: 0.9e6, skyScale: 0.75, smokeScale: 0.4, steps: 24, bloomLevels: 5 },
  { pixels: 1.6e6, skyScale: 1, smokeScale: 0.5, steps: 32, bloomLevels: 5 },
  { pixels: 2.6e6, skyScale: 1, smokeScale: 0.5, steps: 40, bloomLevels: 6 },
];

const STILLS = [PHASES.liftoff, PHASES.ascent, PHASES.bloom, 0.42, 0.6, 0.8, PHASES.orbit];
const SETTLED = 30;
const INTRO_KEY = "launched";

function seenIntro() {
  try {
    const seen = sessionStorage.getItem(INTRO_KEY) === "1";
    sessionStorage.setItem(INTRO_KEY, "1");
    return seen;
  } catch {
    return false;
  }
}

async function loadBitmap(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url}`);
  return createImageBitmap(await res.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
}

export type Controller = { dispose: () => void };

export function startScene(canvas: HTMLCanvasElement): Controller | null {
  const renderer: Renderer | null = createRenderer(canvas);
  if (!renderer) return null;

  const forced = new URLSearchParams(location.search).get("quality");
  const fixedTier = forced !== null && TIERS[Number(forced)] ? Number(forced) : null;
  const coarse = matchMedia("(pointer: coarse)").matches;
  let tier = fixedTier ?? (renderer.software ? 0 : coarse ? 1 : 3);

  let layout: Layout = measure(1, 1);
  let shot: ShotName | null = null;
  let paused = sceneStore.get().paused;
  let time = 20, age = 0, progress = 0, velocity = 0, covered = 0;
  let homeward = 0, depart = 0;
  const pointer = [0, 0], pointerTarget = [0, 0];
  let fade = 1, fadeTime = 0.8, still = -1;
  let raf = 0, last = 0, drawn = false, disposed = false;
  let slowFrames = 0, sampled = 0;
  let earth: "none" | "loading" | "ready" = "none";
  let live = false;

  function loadEarth() {
    if (earth !== "none") return;
    earth = "loading";
    const size = tier >= 2 ? 4096 : 2048;
    Promise.all([loadBitmap(`/scene/earth-day-${size}.webp`), loadBitmap(`/scene/earth-maps-${size}.webp`)])
      .then(([day, maps]) => {
        if (disposed) return;
        renderer!.setEarth(day, maps);
        day.close();
        maps.close();
        earth = "ready";
        request();
      })
      .catch(() => {
        earth = "ready";
        request();
      });
  }

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    const q = TIERS[tier];
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const scale = Math.min(dpr, Math.sqrt(q.pixels / (w * h)));
    renderer!.resize(w * scale, h * scale, q);
    fade = 1;
    remeasure();
  }

  function remeasure() {
    layout = measure(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight);
    request();
  }

  function stage(y: number): Stage {
    const { width: w, height: h, content, hero } = layout;
    const X = (px: number) => (px - w / 2) / h, Y = (px: number) => (h / 2 - px) / h;
    const aspect = w / h;
    const contentRight = content ? X(content.right) : 0;
    const lane = !!content && w >= 1100 && aspect / 2 - contentRight > 0.22;
    const stacked = aspect < 1.15;
    return {
      aspect, lane, stacked, covered, contentRight,
      contentLeft: content ? X(content.left) : -aspect / 2,
      heroRight: hero ? X(hero.right) : 0,
      heroTop: hero ? Y(hero.top) : -0.1,
      heroBottom: hero ? Y(hero.bottom) : -0.2,
      gaps: layout.gaps.filter((g) => g.bottom > y - h * 0.5 && g.top < y + h * 1.5).map((g) => ({ top: Y(g.top - y), bottom: Y(g.bottom - y) })),
    };
  }

  function crossfade(seconds: number) {
    if (!drawn) return;
    renderer!.snapshot();
    fade = 0;
    fadeTime = seconds;
  }

  function nearestStill(p: number) {
    if (shot !== "flight") return Math.round(p * 3) / 3;
    return STILLS.reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a));
  }

  function frame(now: number) {
    raf = 0;
    if (!shot || document.hidden || disposed) return;
    if (shot !== "flight" && earth !== "ready") return;
    const dt = last ? Math.min(0.1, Math.max(0, (now - last) / 1000)) : 1 / 60;
    last = now;
    const y = scrollY;
    const target = progressAt(layout, y);
    const coverTarget = coverageAt(layout, y);
    const s = sceneStore.get();

    if (paused) {
      const next = nearestStill(target);
      if (next !== still) {
        if (still >= 0) crossfade(0.3);
        still = next;
      }
      progress = next;
      velocity = 0;
      covered = coverTarget;
      homeward = s.homeward ? 1 : 0;
      depart = 0;
    } else {
      time += dt;
      age += dt;
      // Long jumps cut ahead and settle over the last stretch.
      if (Math.abs(target - progress) > 0.25) progress = target - Math.sign(target - progress) * 0.08;
      // Critically damped spring.
      const k = 9;
      const steps = Math.ceil(dt / 0.016);
      for (let i = 0; i < steps; i++) {
        const h = dt / steps;
        velocity += ((target - progress) * k * k - 2 * k * velocity) * h;
        progress += velocity * h;
      }
      progress = clamp(progress);
      const ease = 1 - Math.exp(-dt * 6);
      covered += (coverTarget - covered) * ease;
      homeward = clamp(homeward + (s.homeward || s.departing ? dt * 1.4 : -dt * 0.8));
      depart = s.departing ? clamp(depart + dt * 1.6) : 0;
      pointer[0] += (pointerTarget[0] - pointer[0]) * ease * 0.5;
      pointer[1] += (pointerTarget[1] - pointer[1]) * ease * 0.5;
      adapt(dt);
    }
    flightProgress.set(progress);
    fade = Math.min(1, fade + dt / fadeTime);

    const input: Input = {
      progress, time, age, depart,
      homeward: smooth(0, 1, homeward),
      pointer: [pointer[0], pointer[1]],
    };
    renderer!.render(direct(shot, input, stage(y)), smooth(0, 1, fade));
    drawn = true;
    if (!live) {
      live = true;
      sceneStore.set({ status: "live" });
      loadEarth();
    }
    if (!paused || fade < 1) request();
    else last = 0;
  }

  function adapt(dt: number) {
    if (fixedTier !== null || tier === 0) return;
    sampled++;
    if (dt > 1 / 32) slowFrames++;
    if (sampled < 60) return;
    if (slowFrames > 30) {
      tier--;
      resize();
    }
    sampled = slowFrames = 0;
  }

  function request() {
    if (!raf && !disposed) raf = requestAnimationFrame(frame);
  }

  function sync() {
    const s = sceneStore.get();
    if (s.paused !== paused) {
      paused = s.paused;
      still = -1;
      if (paused) age = Math.max(age, SETTLED);
      crossfade(0.3);
    }
    if (s.shot !== shot) {
      const prev = shot;
      shot = s.shot;
      if (shot) {
        if (prev) crossfade(paused ? 0.3 : 0.9);
        else drawn = false;
        layout = measure(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight);
        progress = progressAt(layout, scrollY);
        covered = coverageAt(layout, scrollY);
        velocity = homeward = depart = 0;
        still = -1;
        const skip = paused || (shot === "flight" && (seenIntro() || progress > 0.02));
        age = skip ? SETTLED : 0;
        if (shot !== "flight" || progress > 0.05) loadEarth();
        if (shot !== "flight" && earth !== "ready" && !prev) drawn = false;
      }
    }
    request();
  }

  const onPointer = (e: PointerEvent) => {
    if (shot !== "lost") return;
    pointerTarget[0] = e.clientX / innerWidth - 0.5;
    pointerTarget[1] = 0.5 - e.clientY / innerHeight;
  };
  const onVisibility = () => {
    last = 0;
    request();
  };
  const onLost = (e: Event) => {
    e.preventDefault();
    dispose();
    sceneStore.set({ status: "fallback" });
  };

  let size = "";
  const canvasObserver = new ResizeObserver(() => {
    const next = `${canvas.clientWidth}x${canvas.clientHeight}`;
    if (next !== size && canvas.clientWidth) {
      size = next;
      resize();
    }
  });
  const pageObserver = new ResizeObserver(remeasure);
  canvasObserver.observe(canvas);
  pageObserver.observe(document.body);
  addEventListener("scroll", request, { passive: true });
  addEventListener("pointermove", onPointer, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("webglcontextlost", onLost);
  const unsubscribe = sceneStore.subscribe(sync);

  function dispose() {
    disposed = true;
    cancelAnimationFrame(raf);
    unsubscribe();
    canvasObserver.disconnect();
    pageObserver.disconnect();
    removeEventListener("scroll", request);
    removeEventListener("pointermove", onPointer);
    document.removeEventListener("visibilitychange", onVisibility);
    canvas.removeEventListener("webglcontextlost", onLost);
    renderer!.dispose();
  }

  resize();
  size = `${canvas.clientWidth}x${canvas.clientHeight}`;
  sync();
  return { dispose };
}
