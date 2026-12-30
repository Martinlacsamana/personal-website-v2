// Runs after Tailwind's PostCSS plugin (with `optimize: false`) and keeps two
// details of Tailwind 3's output before optimizing the CSS the usual way.
const postcss = require("postcss");
const { optimize } = require("@tailwindcss/node");

const SHADOW_MIX = /^color-mix\(in oklab, (color-mix\(.*\)) var\(--tw-shadow-alpha\), transparent\)$/;
const OPACITY_MIX = /color-mix\(in oklab, (#[0-9a-f]+|rgb\([^)]*\)) ([\d.]+%), transparent\)/gi;
const FRACTION = /^calc\((\d+) \/ (\d+) \* 100%\)$/;

module.exports = () => ({
  postcssPlugin: "tailwind-compat",
  OnceExit(root) {
    const fractions = new Map();

    root.walkDecls((decl) => {
      // Opacity modifiers stay in sRGB, so color transitions interpolate as before.
      decl.value = decl.value
        .replace(SHADOW_MIX, "$1")
        .replace(OPACITY_MIX, "color-mix(in srgb, $1 $2, transparent)");

      // Lightning CSS rounds 83.333333% to 83.3333%, which shifts text layout.
      const fraction = FRACTION.exec(decl.value);
      if (fraction) {
        const key = `--fraction-${fractions.size}`;
        fractions.set(key, `${Number(((fraction[1] / fraction[2]) * 100).toFixed(6))}%`);
        decl.value = `var(${key})`;
      }
    });

    const css = optimize(root.toString(), { minify: false }).code.replace(
      /var\((--fraction-\d+)\)/g,
      (_, key) => fractions.get(key),
    );
    const from = root.source?.input.file;
    root.removeAll();
    root.append(postcss.parse(css, { from }).nodes);
  },
});
module.exports.postcss = true;
