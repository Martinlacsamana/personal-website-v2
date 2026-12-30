import { useEffect } from "react";

const REVEAL_OPTIONS = {
  delay: 300,
  distance: "50px",
  origin: "bottom",
  reset: false,
  easing: "ease-in-out",
  interval: 200,
};

/** Fades matching elements up the first time they scroll into view. Each call staggers on its own. */
export function useScrollReveal(selector: string) {
  useEffect(() => {
    // Imported here because scrollreveal touches `window` when it loads.
    import("scrollreveal").then(({ default: ScrollReveal }) => {
      ScrollReveal().reveal(selector, REVEAL_OPTIONS);
    });
  }, [selector]);
}
