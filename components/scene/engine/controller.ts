import { shotFor } from "@/lib/routes";
import { coverageAt, measure, progressAt, standsAside, type Layout } from "../measure";
import { LANE_MIN_WIDTH, PHASES, type ShotName } from "../phases";
import { DEPART_SECONDS, flightProgress, sceneStore } from "../store";
import { createAssets } from "./assets";
import { direct } from "./director";
import { clamp, smooth, track } from "./math";
import { createQuality } from "./quality";
import { createRenderer, type Frame, type Renderer } from "./renderer";
import type { Input, Stage } from "./shot";
import { renderThroughDark } from "./transition";

const STILLS = [PHASES.liftoff, PHASES.ascent, PHASES.bloom, 0.43, 0.6, 0.8, PHASES.orbit];
const NIGHT_STILLS = [0, 0.3, 0.5, 0.7, 1];
const SETTLED = 30;
const INTRO_KEY = "launched";
const IDLE_FRAME = 1 / 30;

function seenIntro() {
  try {
    const seen = sessionStorage.getItem(INTRO_KEY) === "1";
    sessionStorage.setItem(INTRO_KEY, "1");
    return seen;
  } catch {
    return false;
  }
}

export type Controller = { dispose: () => void };

export function startScene(canvas: HTMLCanvasElement): Controller | null {
  const created = createRenderer(canvas);
  if (!created) return null;
  const renderer: Renderer = created;

  const query = new URLSearchParams(location.search);
  const coarse = matchMedia("(pointer: coarse)").matches;
  const quality = createQuality(renderer.software, coarse, query.get("quality"));
  // Tablets with room to spare get the detailed textures too.
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const tablet = Math.min(screen.width, screen.height) >= 700 && (memory === undefined || memory >= 4);
  const light = query.get("textures") !== "large" && (renderer.software || (coarse && !tablet));
  const assets = createAssets(renderer, light, {
    ready: request,
    globe: (s) => { earth = s === "night" ? 1 : 0; },
    model: () => { if (fade >= 1 && lastFrame?.bodies?.length) crossfade(0.5); },
    fail,
  });

  let layout: Layout = measure(1, 1);
  let shot: ShotName | null = null;
  let paused = sceneStore.get().paused;
  let time = 20, age = 0, progress = 0, velocity = 0, covered = 0, earth = 0;
  let homeward = 0, depart = 0;
  const pointer = [0, 0], pointerTarget = [0, 0];
  let spin = 0, spinSpeed = 0, push = 0, dragX: number | null = null;
  let fade = 1, fadeTime = 0.8, dip = false, still = -1;
  let raf = 0, last = 0, disposed = false, live = false;
  let lastFrame: Frame | null = null;
  let lastY = -1, active = 0;
  let dock: HTMLElement | null = null, docked = 0, aside = 0;
  let route = location.pathname, page: Element | null = null, leftAt = 0;

  function fail() {
    if (disposed) return;
    dispose();
    sceneStore.set({ status: "fallback" });
  }

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(quality.pixels() / (w * h))) * Math.sqrt(quality.probe());
    renderer.resize(w * scale, h * scale);
    fade = 1;
    remeasure();
  }

  /** True while the router has moved on and the scene has yet to be told, so the last frame holds. */
  function leaving() {
    if (!shot) return false;
    // The router may swap the page and reset the scroll before or after it updates the address.
    const rerouted = location.pathname !== route && shotFor(location.pathname) !== shot;
    if (!rerouted && (!page || page.isConnected)) { leftAt = 0; return false; }
    const now = performance.now();
    leftAt ||= now;
    if (now - leftAt < (rerouted ? 1500 : 300)) return true;
    // No new shot came, so carry on with this one.
    settle();
    remeasure();
    return false;
  }
  function settle() {
    route = location.pathname;
    page = document.querySelector("main");
    leftAt = 0;
  }

  function remeasure() {
    if (leaving()) return;
    layout = measure(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight, shot === "night");
    request();
  }

  function stage(y: number): Stage {
    const { width: w, height: h, content, hero } = layout;
    const X = (px: number) => (px - w / 2) / h, Y = (px: number) => (h / 2 - px) / h;
    const aspect = w / h;
    const contentRight = content ? X(content.right) : 0;
    const d = docked > 0 && dock?.isConnected ? dock.getBoundingClientRect() : null;
    return {
      aspect, covered, contentRight, scroll: y / h,
      floor: layout.floors.length ? Y(track(layout.floors, y)) : undefined,
      blocks: layout.blocks.map((b) => ({ top: Y(b.top - y), bottom: Y(b.bottom - y) })),
      aside,
      dock: d ? { at: [X(d.left + d.width / 2), Y(d.top + d.height * 0.58)], width: d.width / h, left: X(d.left), amount: smooth(0, 1, docked) } : undefined,
      lane: !!content && w >= LANE_MIN_WIDTH,
      stacked: aspect < 1.15,
      heroRight: hero ? X(hero.right) : 0,
      heroTop: hero ? Y(hero.top) : -0.1,
      gaps: layout.gaps
        .filter((g) => g.bottom + g.hold > y - h * 0.5 && g.top < y + h * 1.5)
        .map((g) => {
          const at = y - clamp(y - (g.bottom - h), 0, g.hold);
          return { top: Y(g.top - at), bottom: Y(g.bottom - at), at: g.at, pinned: g.pinned, caption: g.caption / h };
        }),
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
    if (!shot || document.hidden || s.hidden || disposed || !assets.ready(shot)) return;
    if (leaving()) return request();
    const raw = last ? Math.max(0, (now - last) / 1000) : 1 / 60;
    // Ambient motion alone needs only 30 frames a second.
    const busy = scrollY !== lastY || (aside > 0 && aside < 1) || Math.abs(velocity) > 1e-3 || fade < 1 || age < 9 || s.departing || (homeward > 0 && homeward < 1) || (assets.globe && earth < 1) || (docked > 0 && docked < 1) || Math.abs(spinSpeed) > 0.05 || Math.abs(push) > 0.01;
    if (busy) active = now;
    const idle = !paused && now - active > 1000;
    if (idle && last && raw < IDLE_FRAME - 0.004) return request();
    const dt = Math.min(0.1, raw);
    last = now;
    const y = scrollY;
    const target = progressAt(layout, y);
    const coverTarget = coverageAt(layout, y);
    lastY = y;
    if (assets.globe) earth = paused ? 1 : Math.min(1, earth + dt * 1.5);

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
      // Scrolling away during the countdown hurries the launch along.
      if (shot === "flight" && age < SETTLED && y > layout.height * 0.05) age += dt * 8;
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
      homeward = clamp(homeward + (s.homeward ? dt * 0.9 : s.departing ? 0 : -dt * 0.5));
      // A heavy body: it takes up a push gradually and coasts for a long while.
      const taken = push * (1 - Math.exp(-dt * 5));
      push -= taken;
      spinSpeed = clamp(spinSpeed + taken, -2.2, 2.2) * Math.exp(-dt * 0.55);
      spin += spinSpeed * dt;
      depart = s.departing ? clamp(depart + dt / DEPART_SECONDS) : 0;
      pointer[0] += (pointerTarget[0] - pointer[0]) * ease * 0.5;
      pointer[1] += (pointerTarget[1] - pointer[1]) * ease * 0.5;
      if (!idle && fade === 1 && quality.sample(raw)) resize();
    }
    const open = shot === "flight" && layout.width >= LANE_MIN_WIDTH ? s.dock : null;
    if (open) dock = open;
    docked = paused ? (open ? 1 : 0) : clamp(docked + (open ? dt : -dt) * 1.2);
    const past = shot === "flight" && layout.width >= LANE_MIN_WIDTH && standsAside(layout, y);
    aside = paused ? (past ? 1 : 0) : clamp(aside + (past ? dt : -dt) * 1.5);
    flightProgress.set(progress);
    fade = Math.min(1, fade + dt / fadeTime);

    const input: Input = { progress, time, age, depart, earth, homeward: smooth(0, 1, homeward), pointer: [pointer[0], pointer[1]], spin, tier: quality.tier() };
    try {
      lastFrame = direct(shot, input, stage(y));
      if (dip && fade < 1) renderThroughDark(renderer, lastFrame, fade);
      else renderer.render(lastFrame, smooth(0, 1, fade));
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

  function request() {
    if (!raf && !disposed) raf = requestAnimationFrame(frame);
  }

  function sync() {
    const s = sceneStore.get();
    active = performance.now();
    if (s.hidden) last = 0;
    if (shot === "lost" && (s.homeward || s.departing)) assets.prefetch("flight");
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
        layout = measure(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight, shot === "night");
        progress = progressAt(layout, scrollY);
        covered = coverageAt(layout, scrollY);
        velocity = homeward = depart = spin = spinSpeed = push = docked = aside = 0;
        settle();
        still = -1;
        last = 0;
        age = paused || (shot === "flight" && (seenIntro() || progress > 0.02)) ? SETTLED : 0;
        assets.prepare(shot, progress <= 0.02 && scrollY < layout.height * 0.1);
      }
    }
    request();
  }

  const onPointer = (e: PointerEvent) => {
    if (shot !== "lost") return;
    active = performance.now();
    pointerTarget[0] = e.clientX / innerWidth - 0.5;
    pointerTarget[1] = 0.5 - e.clientY / innerHeight;
    if (dragX !== null) {
      push = clamp(push + ((e.clientX - dragX) / innerWidth) * 10, -2.5, 2.5);
      dragX = e.clientX;
    }
  };
  const onPress = (e: PointerEvent) => {
    if (shot === "lost" && !(e.target as Element).closest("a, button")) dragX = e.clientX;
  };
  const onRelease = () => { dragX = null; };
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
  // A paused scene draws only on request, so wake it when another role is opened.
  const roleObserver = new MutationObserver(() => { active = performance.now(); request(); });
  roleObserver.observe(document.body, { subtree: true, attributeFilter: ["data-on"] });
  canvasObserver.observe(canvas);
  pageObserver.observe(document.body);
  addEventListener("scroll", request, { passive: true });
  addEventListener("pointermove", onPointer, { passive: true });
  addEventListener("pointerdown", onPress, { passive: true });
  addEventListener("pointerup", onRelease);
  addEventListener("pointercancel", onRelease);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("webglcontextlost", onLost);
  const unsubscribe = sceneStore.subscribe(sync);

  function dispose() {
    disposed = true;
    cancelAnimationFrame(raf);
    unsubscribe();
    canvasObserver.disconnect();
    pageObserver.disconnect();
    roleObserver.disconnect();
    removeEventListener("scroll", request);
    removeEventListener("pointermove", onPointer);
    removeEventListener("pointerdown", onPress);
    removeEventListener("pointerup", onRelease);
    removeEventListener("pointercancel", onRelease);
    assets.dispose();
    document.removeEventListener("visibilitychange", onVisibility);
    canvas.removeEventListener("webglcontextlost", onLost);
    renderer.dispose();
  }

  resize();
  size = `${canvas.clientWidth}x${canvas.clientHeight}`;
  sync();
  return { dispose };
}
