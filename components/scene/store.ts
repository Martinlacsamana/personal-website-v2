import type { ShotName } from "./phases";

/** Small shared state between the page and the persistent scene. */
export type SceneState = {
  shot: ShotName | null;
  paused: boolean;
  status: "loading" | "live" | "fallback";
  homeward: boolean;
  departing: boolean;
};

/** Length of the flight home from the lost shot. */
export const DEPART_SECONDS = 1.3;

const MOTION_KEY = "motion";
let state: SceneState = { shot: null, paused: false, status: "loading", homeward: false, departing: false };
const initial = state;
const listeners = new Set<() => void>();

export const sceneStore = {
  get: () => state,
  getServer: () => initial,
  set(patch: Partial<SceneState>) {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
};

export function restoreMotionPreference() {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(MOTION_KEY);
  } catch {}
  const paused = saved ? saved === "off" : matchMedia("(prefers-reduced-motion: reduce)").matches;
  sceneStore.set({ paused });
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
  get: () => progress,
  set(p: number) {
    progress = p;
    progressListeners.forEach((l) => l(p));
  },
  subscribe(l: (p: number) => void) {
    progressListeners.add(l);
    l(progress);
    return () => void progressListeners.delete(l);
  },
};
