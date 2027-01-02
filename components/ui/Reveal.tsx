"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useScene } from "@/components/scene/useScene";

/** Fades in [data-reveal] elements below the fold. Without JavaScript they are simply visible. */
export function Reveal() {
  const path = usePathname();
  const paused = useScene((s) => s.paused);
  useEffect(() => {
    if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLElement).dataset.reveal = "shown";
          observer.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    for (const el of document.querySelectorAll<HTMLElement>("[data-reveal]")) {
      if (el.getBoundingClientRect().top < innerHeight) continue;
      el.dataset.reveal = "pending";
      observer.observe(el);
    }
    return () => {
      observer.disconnect();
      document.querySelectorAll<HTMLElement>('[data-reveal="pending"]').forEach((el) => (el.dataset.reveal = ""));
    };
  }, [path, paused]);
  return null;
}
