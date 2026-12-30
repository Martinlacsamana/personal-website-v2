"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { isQuietRoute } from "@/lib/routes";
import type { Controller } from "./engine/controller";
import { coverageAt, measure, progressAt } from "./measure";
import { flightProgress, restoreMotionPreference, sceneStore } from "./store";
import { useScene } from "./useScene";


/** Keeps telemetry moving when there is no renderer. */
function trackWithoutRenderer() {
  let layout = measure(innerWidth, innerHeight);
  const update = () => {
    flightProgress.set(progressAt(layout, scrollY));
    const covered = layout.hero && layout.gaps.length ? Math.min(1, scrollY / (layout.height * 0.6)) : coverageAt(layout, scrollY);
    document.documentElement.style.setProperty("--covered", covered.toFixed(2));
  };
  const observer = new ResizeObserver(() => {
    layout = measure(innerWidth, innerHeight);
    update();
  });
  observer.observe(document.body);
  addEventListener("scroll", update, { passive: true });
  update();
  return () => {
    observer.disconnect();
    removeEventListener("scroll", update);
  };
}

export function Scene() {
  const host = useRef<HTMLDivElement>(null);
  const quiet = isQuietRoute(usePathname());
  const status = useScene((s) => s.status);

  useEffect(restoreMotionPreference, []);

  useEffect(() => {
    if (quiet) {
      sceneStore.set({ shot: null });
      return;
    }
    const el = host.current!;
    const canvas = document.createElement("canvas");
    el.appendChild(canvas);
    let controller: Controller | null = null;
    let stop: (() => void) | undefined;
    let cancelled = false;

    const fail = () => {
      sceneStore.set({ status: "fallback" });
      stop ??= trackWithoutRenderer();
    };
    const unsubscribe = sceneStore.subscribe(() => {
      if (sceneStore.get().status === "fallback") stop ??= trackWithoutRenderer();
    });
    // Loaded on demand so the renderer never delays the first paint.
    const start = () =>
      import("./engine/controller")
        .then(({ startScene }) => {
          if (cancelled) return;
          controller = startScene(canvas);
          if (!controller) fail();
        })
        .catch(fail);
    // Let the page paint and hydrate before loading and compiling the renderer.
    const hasIdle = "requestIdleCallback" in window;
    const id = hasIdle ? requestIdleCallback(start, { timeout: 1200 }) : setTimeout(start, 200);

    return () => {
      cancelled = true;
      if (hasIdle) cancelIdleCallback(id as number);
      else clearTimeout(id);
      unsubscribe();
      controller?.dispose();
      stop?.();
      canvas.remove();
      sceneStore.set({ status: "loading" });
    };
  }, [quiet]);

  if (quiet) return null;
  return <div ref={host} className="scene" data-status={status} aria-hidden="true" />;
}
