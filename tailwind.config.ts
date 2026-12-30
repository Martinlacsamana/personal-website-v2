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
  zIndex,
} from "./styles/tokens";

const config: Config = {
  // Class-based so leftover `dark:` utilities stay inactive.
  darkMode: ["class"],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ...colors,
        // Temporary alias until components/about migrates.
        "martin-cyan": colors.brand.cyan,
      },
      borderRadius,
      spacing,
      fontSize,
      lineHeight,
      letterSpacing,
      opacity,
      scale,
      zIndex,
      transitionProperty,
      keyframes,
      animation,
      backgroundImage: {
        // Temporary alias until components/about migrates.
        "gradient-conic": "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
      },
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
