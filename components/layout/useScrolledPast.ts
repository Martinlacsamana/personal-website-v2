import { useEffect, useState } from "react";

/**
 * Turns true once the page scrolls past `enter` and false again below `leave`.
 * A lower `leave` keeps layout shifts near the boundary from toggling it back and forth.
 */
export function useScrolledPast(enter: number, leave: number) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled((wasScrolled) => (wasScrolled ? y >= leave : y > enter));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [enter, leave]);

  return scrolled;
}
