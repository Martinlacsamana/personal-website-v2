"use client";
import { useEffect } from "react";
import type { ShotName } from "./phases";
import { sceneStore } from "./store";

/** Tells the persistent scene which shot this page uses, and paints its still until the scene is live. */
export function SceneShot({ shot }: { shot: ShotName }) {
  useEffect(() => {
    sceneStore.set({ shot, homeward: false, departing: false });
  }, [shot]);
  return <div className="scene-poster" data-shot={shot} aria-hidden="true" />;
}
