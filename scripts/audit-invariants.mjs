import { execSync } from "node:child_process";
import { appendFileSync, existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const root = process.cwd();

function collectFiles(dir, extensions) {
  const results = [];
  if (!existsSync(dir)) return results;
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      results.push(...collectFiles(full, extensions));
    } else if (extensions.some((ext) => full.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

const checks = [];

// 1. Run Vitest accounting, detective, security and property suite
const testStart = Date.now();
execSync("npm run test", { stdio: "inherit" });
checks.push({
  name: "Vitest unit, hardening and seeded property suite",
  status: "PASS",
  detail: `Completed in ${((Date.now() - testStart) / 1000).toFixed(2)}s`,
});

// 2. Verify pure domain isolation (zero browser or React imports in src/domain/)
const domainFiles = collectFiles(path.join(root, "src", "domain"), [".ts", ".tsx"]);
const forbiddenDomain = /\b(window|document|localStorage|sessionStorage)\b|from\s+["']react["']/;
const domainViolations = [];
for (const file of domainFiles) {
  const text = readFileSync(file, "utf8");
  if (forbiddenDomain.test(text)) domainViolations.push(path.relative(root, file));
}
if (domainViolations.length > 0) {
  throw new Error(`Browser or React reference found in src/domain/: ${domainViolations.join(", ")}`);
}
checks.push({
  name: "Pure domain layer isolation (src/domain/)",
  status: "PASS",
  detail: `${domainFiles.length} domain files verified free of browser/React APIs`,
});

// 3. Verify Worldwide English hygiene across source, tests and docs
const textFiles = [
  ...collectFiles(path.join(root, "src"), [".ts", ".tsx", ".css", ".js"]),
  ...collectFiles(path.join(root, "tests"), [".ts", ".tsx"]),
  ...collectFiles(path.join(root, "docs"), [".md"]),
  path.join(root, "README.md"),
  path.join(root, "AGENTS.md"),
].filter((file) => existsSync(file));

const thaiPattern = /[\u0E00-\u0E7F]/;
const thaiHits = [];
for (const file of textFiles) {
  if (thaiPattern.test(readFileSync(file, "utf8"))) {
    thaiHits.push(path.relative(root, file));
  }
}
if (thaiHits.length > 0) {
  throw new Error(`Non-English Thai characters detected in tracked files: ${thaiHits.join(", ")}`);
}
checks.push({
  name: "Worldwide English repository hygiene",
  status: "PASS",
  detail: `${textFiles.length} source, test and documentation files scanned cleanly`,
});

// 4. Verify GitHub Pages publishing marker
const hasNoJekyll = existsSync(path.join(root, "public", ".nojekyll"));
if (!hasNoJekyll) {
  throw new Error("Missing public/.nojekyll required for GitHub Pages static assets");
}
checks.push({
  name: "GitHub Pages static asset marker (public/.nojekyll)",
  status: "PASS",
  detail: "Present",
});

const summaryLines = [
  "## TillAudit Accounting Invariant & Health Audit",
  "",
  `Timestamp (UTC): \`${new Date().toISOString()}\``,
  "",
  "| Check | Status | Detail |",
  "| --- | :---: | --- |",
  ...checks.map((c) => `| ${c.name} | ${c.status} | ${c.detail} |`),
  "",
];
const summary = summaryLines.join("\n");
console.log("\n" + summary);

if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + "\n", "utf8");
}
