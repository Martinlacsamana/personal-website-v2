import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";
import {
  animation,
  borderRadius,
  colors,
  fontSize,
  keyframes,
  letterSpacing,
  lineHeight,
  opacity,
  scale,
  spacing,
  transitionProperty,
  transitionTimingFunction,
  zIndex,
} from "./styles/tokens";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    // Closed palette: only tokens and daisyUI theme colors compile.
    colors: { transparent: "transparent", current: "currentColor", ...colors },
    extend: {
      borderColor: { DEFAULT: colors.line },
      borderRadius,
      spacing,
      fontSize,
      lineHeight,
      letterSpacing,
      opacity,
      scale,
      zIndex,
      transitionProperty,
      transitionTimingFunction,
      keyframes,
      animation,
    },
  },
  plugins: [
    // A default import of daisyUI 4 silently produces no styles.
    require("daisyui"),
    // Applied on the menu list so these outrank daisyUI's own item styles.
    plugin(({ addVariant }) => {
      addVariant("menu-link-hover", "& li>a:hover");
      addVariant("menu-link-focus", "& li>a:focus");
    }),
  ],
};

export default config;
