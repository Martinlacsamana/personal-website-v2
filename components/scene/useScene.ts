"use client";
import { useSyncExternalStore } from "react";
import { sceneStore, type SceneState } from "./store";

export function useScene<T>(select: (s: SceneState) => T): T {
  return useSyncExternalStore(sceneStore.subscribe, () => select(sceneStore.get()), () => select(sceneStore.getServer()));
}
