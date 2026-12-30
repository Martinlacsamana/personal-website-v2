import { coverageAt, measure, progressAt, type Layout } from "../measure";
import { LANE_MIN_WIDTH, PHASES, type ShotName } from "../phases";
import { DEPART_SECONDS, flightProgress, sceneStore } from "../store";
import { direct } from "./director";
import { clamp, smooth } from "./math";
import { createRenderer, type Frame, type Renderer, type Sprite, type TextureName } from "./renderer";
import type { Input, Stage } from "./shot";

/** Pixel budget for each quality tier. */
const TIERS = [0.4e6, 0.8e6, 1.5e6, 2.6e6];
const STILLS = [PHASES.liftoff, PHASES.ascent, PHASES.bloom, 0.43, 0.6, 0.8, PHASES.orbit];
const NIGHT_STILLS = [0, 0.3, 0.5, 0.7, 1];
const SETTLED = 30;
const INTRO_KEY = "launched";
const SAMPLE = 24;
/** Bump when files in public/scene change, since browsers cache them. */
const ASSET_VERSION = 3;
const IDLE_FRAME = 1 / 30;

const LAUNCH: TextureName[] = ["dusk", "smoke", "deck", "trail", "tower", "shore", "glints"];
const NEEDS: Record<ShotName, TextureName[]> = {
  flight: [...LAUNCH, "galaxy"],
  night: ["galaxy"],
  lost: ["galaxy", "far-earth"],
};

function seenIntro() {
  try {
    const seen = sessionStorage.getItem(INTRO_KEY) === "1";
    sessionStorage.setItem(INTRO_KEY, "1");
    return seen;
  } catch {
    return false;
  }
}

async function fetchBlob(file: string, retries = 1): Promise<Blob> {
  try {
    const res = await fetch(`/scene/${file}.webp?v=${ASSET_VERSION}`);
    if (!res.ok) throw new Error(`Failed to load ${file}`);
    return await res.blob();
  } catch (err) {
    if (!retries) throw err;
    await new Promise((r) => setTimeout(r, 800));
    return fetchBlob(file, retries - 1);
  }
}
const decode = (blob: Blob) => createImageBitmap(blob, { premultiplyAlpha: "premultiply" });

export type Controller = { dispose: () => void };

export function startScene(canvas: HTMLCanvasElement): Controller | null {
  const created = createRenderer(canvas);
  if (!created) return null;
  const renderer: Renderer = created;

  const forced = new URLSearchParams(location.search).get("quality");
  const fixed = forced !== null && TIERS[Number(forced)] ? Number(forced) : null;
  const coarse = matchMedia("(pointer: coarse)").matches;
  let tier = fixed ?? (renderer.software ? 0 : coarse ? 1 : 2);
  const ceiling = renderer.software ? 1 : coarse ? 2 : 3;
  const light = renderer.software || coarse;
  const plateSize = light ? 1536 : 4096;
  const fileFor = (name: TextureName) => (name === "dusk" ? `dusk-${light ? 1280 : 2560}` : name);

  let layout: Layout = measure(1, 1);
  let shot: ShotName | null = null;
  let paused = sceneStore.get().paused;
  let time = 20, age = 0, progress = 0, velocity = 0, covered = 0, earth = 0;
  let homeward = 0, depart = 0;
  const pointer = [0, 0], pointerTarget = [0, 0];
  let fade = 1, fadeTime = 0.8, dip = false, still = -1;
  let raf = 0, last = 0, disposed = false, live = false;
  let lastFrame: Frame | null = null;
  let samples: number[] = [], fast = 0, locked = false, capped = false, before = 0, lastY = -1, active = 0;
  const loading = new Map<string, Promise<void>>();
  let globe = "", wanted = "";

  function load(name: TextureName) {
    let job = loading.get(name);
    if (!job) {
      job = fetchBlob(fileFor(name)).then(decode).then((img) => {
        if (!disposed) renderer.load(name, img);
        img.close();
      });
      job.catch(() => loading.delete(name));
      loading.set(name, job);
    }
    return job;
  }

  function fail() {
    if (disposed) return;
    dispose();
    sceneStore.set({ status: "fallback" });
  }

  const ready = (s: ShotName) => NEEDS[s].every((n) => renderer.has(n)) && (s !== "night" || globe === "home");

  const plates = new Map<string, Promise<Blob[]>>();
  function fetchPlates(want: string) {
    let job = plates.get(want);
    if (!job) {
      job = Promise.all(["day", "night"].map((k) => fetchBlob(`${want}-${k}-${plateSize}`)));
      job.catch(() => plates.delete(want));
      plates.set(want, job);
    }
    return job;
  }

  function prepare(s: ShotName) {
    Promise.all(NEEDS[s].map((n) => load(n))).then(request, () => shot === s && fail());
    if (s === "lost") return;
    const want = s === "night" ? "home" : "earth";
    wanted = want;
    if (globe === want) return;
    globe = "";
    earth = 0;
    fetchPlates(want).then((blobs) => Promise.all(blobs.map(decode))).then(([day, night]) => {
      if (!disposed && wanted === want) {
        renderer.load("day", day);
        renderer.load("night", night);
        globe = want;
        if (s === "night" || paused) earth = 1;
        request();
      }
      day.close();
      night.close();
    }, () => wanted === want && shot === s && fail());
  }

  /** Fetches what the home page needs ahead of leaving for it. */
  function prefetchHome() {
    NEEDS.flight.forEach((n) => load(n).catch(() => {}));
    fetchPlates("earth").catch(() => {});
  }

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(TIERS[tier] / (w * h)));
    renderer.resize(w * scale, h * scale);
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
    return {
      aspect, covered, contentRight, scroll: y / h,
      lane: !!content && w >= LANE_MIN_WIDTH,
      stacked: aspect < 1.15,
      heroRight: hero ? X(hero.right) : 0,
      heroTop: hero ? Y(hero.top) : -0.1,
      gaps: layout.gaps
        .filter((g) => g.bottom > y - h * 0.5 && g.top < y + h * 1.5)
        .map((g) => ({ top: Y(g.top - y), bottom: Y(g.bottom - y), at: g.at, pinned: g.pinned, caption: g.caption / h })),
    };
  }

  function crossfade(seconds: number, throughDark = false) {
    if (!lastFrame) return;
    renderer.snapshot(lastFrame);
    fade = 0;
    fadeTime = seconds;
    dip = throughDark;
  }

  function nearestStill(p: number) {
    return (shot === "flight" ? STILLS : NIGHT_STILLS).reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a));
  }

  function frame(now: number) {
    raf = 0;
    const s = sceneStore.get();
    if (!shot || document.hidden || s.hidden || disposed || !ready(shot)) return;
    const raw = last ? Math.max(0, (now - last) / 1000) : 1 / 60;
    // Ambient motion alone needs only 30 frames a second.
    const busy = scrollY !== lastY || Math.abs(velocity) > 1e-3 || fade < 1 || age < 6 || s.departing || (homeward > 0 && homeward < 1) || (globe && earth < 1);
    if (busy) active = now;
    const idle = !paused && now - active > 1000;
    if (idle && last && raw < IDLE_FRAME - 0.004) return request();
    const dt = Math.min(0.1, raw);
    last = now;
    const y = scrollY;
    const target = progressAt(layout, y);
    const coverTarget = coverageAt(layout, y);
    lastY = y;
    if (globe) earth = paused ? 1 : Math.min(1, earth + dt * 1.5);

    if (paused) {
      const next = nearestStill(target);
      // On narrow layouts the vehicle is tied to the page, so it follows the scroll directly.
      const tied = shot === "flight" && layout.width < LANE_MIN_WIDTH;
      if (next !== still) {
        if (still >= 0 && !tied) crossfade(0.3);
        still = next;
      }
      progress = tied ? target : next;
      velocity = 0;
      covered = coverTarget;
      homeward = s.homeward ? 1 : 0;
      depart = 0;
    } else {
      time += dt;
      age += dt;
      // Long jumps cut ahead and settle over the last stretch.
      if (Math.abs(target - progress) > 0.25) progress = target - Math.sign(target - progress) * 0.06;
      // Narrow layouts tie the vehicle to the page, so it follows the scroll closely.
      const k = layout.width < LANE_MIN_WIDTH ? 22 : 9;
      const steps = Math.max(1, Math.ceil(dt / 0.016));
      for (let i = 0; i < steps; i++) {
        const h = dt / steps;
        velocity += ((target - progress) * k * k - 2 * k * velocity) * h;
        progress += velocity * h;
      }
      progress = clamp(progress);
      const ease = 1 - Math.exp(-dt * 6);
      covered += (coverTarget - covered) * ease;
      homeward = clamp(homeward + (s.homeward ? dt * 1.6 : s.departing ? 0 : -dt * 0.8));
      depart = s.departing ? clamp(depart + dt / DEPART_SECONDS) : 0;
      pointer[0] += (pointerTarget[0] - pointer[0]) * ease * 0.5;
      pointer[1] += (pointerTarget[1] - pointer[1]) * ease * 0.5;
      if (!idle) adapt(raw);
    }
    flightProgress.set(progress);
    fade = Math.min(1, fade + dt / fadeTime);

    const input: Input = { progress, time, age, depart, earth, homeward: smooth(0, 1, homeward), pointer: [pointer[0], pointer[1]] };
    try {
      lastFrame = direct(shot, input, stage(y));
      if (dip && fade < 1) {
        // Pass through darkness into the new shot.
        const k = smooth(0.3, 1, fade);
        const b = lastFrame.backdrop;
        b.exposure *= k;
        b.shift = [b.shift[0], b.shift[1] + (1 - k) * 0.2];
        if (lastFrame.bodies) lastFrame.bodies = lastFrame.bodies.map((v) => ({ ...v, alpha: (v.alpha ?? 1) * k }));
        const dim = (list: Sprite[]) => list.map((v) => ({ ...v, alpha: (v.alpha ?? 1) * k }));
        lastFrame.sprites = dim(lastFrame.sprites);
        if (lastFrame.front) lastFrame.front = dim(lastFrame.front);
        renderer.render(lastFrame, smooth(0, 0.4, fade));
      } else renderer.render(lastFrame, smooth(0, 1, fade));
    } catch (err) {
      console.error(err);
      fail();
      return;
    }
    if (!live) {
      live = true;
      sceneStore.set({ status: "live" });
    }
    if (!paused || fade < 1) request();
    else last = 0;
  }

  /** Steps resolution down quickly when frames run long, and up cautiously when there is headroom. */
  function adapt(dt: number) {
    if (fixed !== null || fade < 1) return;
    samples.push(dt);
    if (samples.length < SAMPLE) return;
    const median = samples.sort((a, b) => a - b)[SAMPLE >> 1];
    samples = [];
    if (before) {
      // A lower resolution that bought nothing means the display itself is capped.
      capped = median > before * 0.9 && median < 1 / 25;
      before = 0;
      if (capped) {
        tier++;
        resize();
        return;
      }
    }
    if (capped) return;
    if (median > 1 / 40 && tier > 0) {
      before = median;
      tier--;
      locked = true;
      resize();
    } else if (median < 1 / 55 && !locked && tier < ceiling && ++fast >= 5) {
      fast = 0;
      tier++;
      resize();
    }
  }

  function request() {
    if (!raf && !disposed) raf = requestAnimationFrame(frame);
  }

  function sync() {
    const s = sceneStore.get();
    active = performance.now();
    if (s.hidden) last = 0;
    if (shot === "lost" && (s.homeward || s.departing)) prefetchHome();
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
        if (prev) crossfade(paused ? 0.3 : 0.9, !paused);
        else lastFrame = null;
        layout = measure(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight);
        progress = progressAt(layout, scrollY);
        covered = coverageAt(layout, scrollY);
        velocity = homeward = depart = 0;
        still = -1;
        last = 0;
        age = paused || (shot === "flight" && (seenIntro() || progress > 0.02)) ? SETTLED : 0;
        prepare(shot);
      }
    }
    request();
  }

  const onPointer = (e: PointerEvent) => {
    if (shot !== "lost") return;
    active = performance.now();
    pointerTarget[0] = e.clientX / innerWidth - 0.5;
    pointerTarget[1] = 0.5 - e.clientY / innerHeight;
  };
  const onVisibility = () => {
    last = 0;
    request();
  };
  const onLost = (e: Event) => {
    e.preventDefault();
    fail();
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
    renderer.dispose();
  }

  resize();
  size = `${canvas.clientWidth}x${canvas.clientHeight}`;
  sync();
  return { dispose };
}
