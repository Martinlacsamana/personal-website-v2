import type { ShotName } from "./phases";

/** Small shared state between the page and the persistent scene. */
export type SceneState = {
  shot: ShotName | null;
  paused: boolean;
  status: "loading" | "live" | "fallback";
  homeward: boolean;
  departing: boolean;
  /** An opening in the page that the ship flies into. */
  dock: HTMLElement | null;
  /** Covered by an opaque overlay. */
  hidden: boolean;
};

/** Length of the flight home from the lost shot. */
export const DEPART_SECONDS = 1.3;

const MOTION_KEY = "motion";
let state: SceneState = { shot: null, paused: false, status: "loading", homeward: false, departing: false, dock: null, hidden: false };
const initial = state;
const listeners = new Set<() => void>();

export const sceneStore = {
  get: () => state,
  getServer: () => initial,
  set(patch: Partial<SceneState>) {
    state = { ...state, ...patch };
    if (patch.paused !== undefined) document.documentElement.toggleAttribute("data-still", patch.paused);
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
};

/** Applies the saved choice, or follows the system setting until one is made. */
export function restoreMotionPreference() {
  const system = matchMedia("(prefers-reduced-motion: reduce)");
  const apply = () => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(MOTION_KEY);
    } catch {}
    sceneStore.set({ paused: saved ? saved === "off" : system.matches });
  };
  apply();
  system.addEventListener("change", apply);
  return () => system.removeEventListener("change", apply);
}

export function setMotionPaused(paused: boolean) {
  try {
    localStorage.setItem(MOTION_KEY, paused ? "off" : "on");
  } catch {}
  sceneStore.set({ paused });
}

/** Per-frame flight progress, kept outside React state. */
let progress = 0;
const progressListeners = new Set<(p: number) => void>();
export const flightProgress = {
  set(p: number) {
    if (Math.abs(p - progress) < 1e-4) return;
    progress = p;
    progressListeners.forEach((l) => l(p));
  },
  subscribe(l: (p: number) => void) {
    progressListeners.add(l);
    l(progress);
    return () => void progressListeners.delete(l);
  },
};
