// Production build with the date pinned, so prerendered dates match the frozen test clock.
// Webpack matches `npm run build`: Turbopack rounds fractional widths and shifts text pixels.
const { spawnSync } = require("node:child_process");
const path = require("node:path");

const preload = `--require ${path.join(__dirname, "pin-date.cjs")}`;
const result = spawnSync(process.execPath, [require.resolve("next/dist/bin/next"), "build", "--webpack"], {
  stdio: "inherit",
  env: {
    ...process.env,
    NEXT_TELEMETRY_DISABLED: "1",
    NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ""} ${preload}`.trim(),
  },
});
process.exit(result.status ?? 1);
