// Design tokens. tailwind.config.ts exposes these on top of Tailwind's default scales.
// Values are literal so generated CSS matches the original site exactly.

/** Brand colors as "r, g, b", for places that need a literal rgba() such as Framer Motion. */
export const brandRgb = {
  cyan: "92, 195, 250",
  pink: "250, 117, 248",
  purple: "158, 110, 230",
};

export const colors = {
  background: "#000",
  foreground: "#fff",
  body: "hsl(0 0% 98%)",
  line: "hsl(0 0% 89.8%)",

  copy: { DEFAULT: "#d1d5db", light: "#e5e7eb", bright: "#f3f4f6" },
  subtle: "#9ca3af",
  muted: "#6b7280",
  placeholder: "#4b5563",
  surface: { DEFAULT: "#111827", raised: "#1f2937" },

  panel: {
    DEFAULT: "#18181b",
    border: "#27272a",
    raised: "#3f3f46",
    muted: "#a1a1aa",
    foreground: "#e4e4e7",
  },

  highlight: { DEFAULT: "#facc15", strong: "#eab308" },
  cta: "#6b21a8",

  brand: {
    cyan: `rgb(${brandRgb.cyan})`,
    pink: `rgb(${brandRgb.pink})`,
    purple: `rgb(${brandRgb.purple})`,
  },

  // Decorative hues for glows and gradients.
  cyan: { 300: "#67e8f9", 400: "#22d3ee", 500: "#06b6d4" },
  fuchsia: { 400: "#e879f9", 500: "#d946ef" },
  violet: { 400: "#a78bfa", 500: "#8b5cf6" },
  rose: { 300: "#fda4af", 400: "#fb7185" },
  teal: { 300: "#5eead4" },
  slate: { 400: "#94a3b8" },
  yellow: { 200: "#fef08a" },
  red: { 300: "#fca5a5" },
  pink: { 300: "#f9a8d4" },
};

export const borderRadius = {
  md: "0.375rem",
  lg: "0.5rem",
};

export const spacing = {
  50: "12.5rem",
  75: "18.75rem",
  100: "25rem",
  112: "28rem",
  experience: "550px",
  callout: "479px",
  bleed: "50vw",
  nudge: "0.5px",
};

// Size only, so these inherit line height like the arbitrary values they replace.
export const fontSize = {
  "2xs": "10px",
  "copy-sm": "15px",
};

export const lineHeight = {
  callout: "45px",
};

export const letterSpacing = {
  label: "0.2em",
};

export const opacity = {
  4: "0.04",
  6: "0.06",
  11: "0.11",
};

export const scale = {
  98: "0.98",
  102: "1.02",
};

export const zIndex = {
  1: "1",
};

export const transitionProperty = {
  nav: "max-width,border-radius,padding,background-color,box-shadow,border-color",
  "fade-move": "opacity,transform",
};

export const keyframes = {
  blink: { "50%": { opacity: "0" } },
};

export const animation = {
  blink: "blink 0.75s steps(40) infinite",
};

export const transitionTimingFunction = {
  standard: "ease",
};
