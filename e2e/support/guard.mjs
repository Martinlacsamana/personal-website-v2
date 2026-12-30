// Fails when the diff between two commits touches the locked baseline or its checks.
// Usage: node guard.mjs <base> <head>
import { execFileSync } from "node:child_process";

const [base, head] = process.argv.slice(2);
if (!base || !head) {
  console.error("Usage: node guard.mjs <base> <head>");
  process.exit(2);
}
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

const LOCKED = [/^e2e\//, /^playwright\.config\./, /^\.github\//];
const LOCKED_SCRIPTS = ["build", "start", "lint", "typecheck", "build:e2e", "test:e2e", "test:docker", "test:perf"];

const mergeBase = git("merge-base", base, head).trim();
const changed = git("diff", "--name-only", "--no-renames", "-z", mergeBase, head).split("\0").filter(Boolean);
const problems = changed.filter((f) => LOCKED.some((re) => re.test(f)));

const pkg = (ref) => JSON.parse(git("show", `${ref}:package.json`));
const before = pkg(mergeBase);
const after = pkg(head);
for (const name of LOCKED_SCRIPTS) {
  for (const key of [name, `pre${name}`, `post${name}`]) {
    if (before.scripts?.[key] !== after.scripts?.[key]) problems.push(`package.json scripts.${key}`);
  }
}
const pw = (p) => p.devDependencies?.["@playwright/test"] ?? p.dependencies?.["@playwright/test"];
if (pw(before) !== pw(after)) problems.push("package.json @playwright/test version");

if (problems.length) {
  console.error("This change edits the locked baseline or its checks:");
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log(`Baseline guard passed (${changed.length} changed files, none locked).`);
