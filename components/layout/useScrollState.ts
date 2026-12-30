"use client";
import { useEffect, useState } from "react";

/** Whether the page has scrolled past `offset`, and which section is in view. */
export function useScrollState(ids: string[], offset = 40) {
  const [scrolled, setScrolled] = useState(false);
  const [deep, setDeep] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join();

  useEffect(() => {
    const list = key ? key.split(",") : [];
    let raf = 0;
    const update = () => {
      raf = 0;
      setScrolled(scrollY > offset);
      setDeep(scrollY > innerHeight * 0.45);
      let current: string | null = null;
      for (const id of list) {
        const r = document.getElementById(id)?.getBoundingClientRect();
        if (r && r.top < innerHeight * 0.4 && r.bottom > innerHeight * 0.4) current = id;
      }
      setActive(current);
    };
    const onScroll = () => { raf ||= requestAnimationFrame(update); };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
    };
  }, [key, offset]);

  return { scrolled, deep, active };
}
