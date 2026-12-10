import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const checks = [];
let exitCode = 0;

function collectFiles(directory, extensions) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) return collectFiles(file, extensions);
    return entry.isFile() && extensions.includes(path.extname(entry.name)) ? [file] : [];
  }).sort();
}

function runCheck(name, check) {
  try {
    checks.push({ name, status: "PASS", detail: check() });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error(detail);
    checks.push({ name, status: "FAIL", detail });
    exitCode ||= error.exitCode ?? 1;
  }
}

const jsExtensions = [".ts", ".tsx", ".js", ".cjs", ".mjs"];

runCheck("Vitest unit, hardening and seeded property suite", () => {
  const start = Date.now();
  const options = { cwd: root, stdio: "inherit" };
  const result = process.env.npm_execpath
    ? spawnSync(process.execPath, [process.env.npm_execpath, "run", "test"], options)
    : spawnSync("npm run test", { ...options, shell: true });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const reason = result.signal ? `signal ${result.signal}` : `exit code ${result.status}`;
    throw Object.assign(new Error(`npm run test failed (${reason})`), { exitCode: result.status ?? 1 });
  }
  return `Completed in ${((Date.now() - start) / 1000).toFixed(2)}s`;
});

runCheck("Domain isolation scan", () => {
  const files = collectFiles(path.join(root, "src", "domain"), jsExtensions);
  const forbidden = /\b(?:window|document|localStorage|sessionStorage)\b|(?:from\s*|import\s*|(?:import|require)\s*\(\s*)["']react(?:-dom)?(?:\/[^"']*)?["']/;
  const violations = files.filter((file) => forbidden.test(readFileSync(file, "utf8")));
  if (violations.length > 0) {
    throw new Error(`Browser or React references found in ${violations.map((file) => path.relative(root, file)).join(", ")}`);
  }
  return `${files.length} domain files scanned for browser globals and React imports`;
});

runCheck("Thai character scan", () => {
  const files = [
    ...collectFiles(path.join(root, "src"), [...jsExtensions, ".css"]),
    ...collectFiles(path.join(root, "tests"), jsExtensions),
    ...collectFiles(path.join(root, "docs"), [".md"]),
    ...collectFiles(path.join(root, "scripts"), jsExtensions),
    ...collectFiles(path.join(root, ".github", "workflows"), [".yml", ".yaml"]),
    ...["README.md", "AGENTS.md", "LICENSE", "package.json", "package-lock.json",
      "next.config.ts", "tailwind.config.ts", "vitest.config.ts", "tsconfig.json",
      "eslint.config.mjs", "postcss.config.mjs"].map((file) => path.join(root, file)),
  ];
  const thaiPattern = /[\u0E00-\u0E7F]/;
  const violations = files.filter((file) => thaiPattern.test(readFileSync(file, "utf8")));
  if (violations.length > 0) {
    throw new Error(`Thai characters found in ${violations.map((file) => path.relative(root, file)).join(", ")}`);
  }
  return `${files.length} project text files scanned`;
});

runCheck("GitHub Pages static asset marker", () => {
  if (!existsSync(path.join(root, "public", ".nojekyll"))) {
    throw new Error("Missing public/.nojekyll");
  }
  return "public/.nojekyll is present";
});

const summary = [
  "## TillAudit Invariant & Health Audit",
  "",
  `Timestamp (UTC): \`${new Date().toISOString()}\``,
  "",
  "| Check | Status | Detail |",
  "| --- | :---: | --- |",
  ...checks.map(({ name, status, detail }) =>
    `| ${name} | ${status} | ${detail.replaceAll("|", "\\|").replace(/[\r\n]+/g, " ")} |`),
  "",
].join("\n");

console.log("\n" + summary);

if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + "\n", "utf8");
}
process.exitCode = exitCode;
