"use client";
import { useEffect, useState } from "react";

/** Whether the page has scrolled past `offset`, whether the reader is heading down, and which section is in view. */
export function useScrollState(ids: string[], offset = 40) {
  const [scrolled, setScrolled] = useState(false);
  const [deep, setDeep] = useState(false);
  const [away, setAway] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join();

  useEffect(() => {
    const list = key ? key.split(",") : [];
    let raf = 0, anchor = scrollY, jumping = false;
    // Following a link keeps the header in reach until the reader scrolls on their own.
    const onJump = (e: Event) => {
      if (e.type === "click" && !(e.target as Element).closest("a[href*='#']")) return;
      jumping = true;
      setAway(false);
    };
    const onOwn = () => { jumping = false; };
    const update = () => {
      raf = 0;
      setScrolled(scrollY > offset);
      setDeep(scrollY > innerHeight * 0.45);
      const finale = document.getElementById("contact")?.getBoundingClientRect().top ?? Infinity;
      const end = document.documentElement.scrollHeight - innerHeight - 80;
      if (jumping || scrollY < innerHeight * 0.6 || scrollY > end || finale < innerHeight * 0.3) {
        setAway(false);
        anchor = scrollY;
      } else if (Math.abs(scrollY - anchor) > 60) {
        setAway(scrollY > anchor);
        anchor = scrollY;
      }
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
    const own = ["wheel", "touchstart", "keydown", "pointerdown"];
    addEventListener("click", onJump, true);
    addEventListener("hashchange", onJump);
    own.forEach((e) => addEventListener(e, onOwn, { passive: true }));
    return () => {
      removeEventListener("click", onJump, true);
      removeEventListener("hashchange", onJump);
      own.forEach((e) => removeEventListener(e, onOwn));
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
    };
  }, [key, offset]);

  return { scrolled, deep, away, active };
}
