# TillAudit — Codex Evidence Pack

**Project:** `TillAudit` (Shift-Close, Cash Variance Detective & Double-Entry Ledger)  
**Repository:** `https://github.com/Techfrontiers/tillaudit`  
**Live Deployment (Cloudflare Workers):** [https://tillaudit.rung81shop-854.workers.dev](https://tillaudit.rung81shop-854.workers.dev)  
**GitHub Pages (Planned):** `https://techfrontiers.github.io/tillaudit/`

This evidence pack documents every stage of building `TillAudit` from problem discovery through automated continuous verification, mapping factual repository artifacts to each evaluation pillar.

---

## 1. Lifecycle Coverage & Depth (8/8 Stages)

Each stage was developed on a dedicated branch in strict sequential order with factual evidence records:

| Stage | Branch | Primary Deliverables | Stage Record | Status |
| --- | --- | --- | --- | --- |
| **1. Understand** | `stage-1/understand` | Problem discovery across 3 industries, 5-cause variance taxonomy, worked 8-account balanced close, `AGENTS.md` contributor contract | [stage-1-understand.md](stage-1-understand.md) | Complete |
| **2. Plan** | `stage-2/plan-and-skills` | Full TypeScript domain & UI specification (`docs/spec.md`), 59-case test matrix (T01–T59), 2 custom project skills in `.agents/skills/` | [stage-2-plan.md](stage-2-plan.md) | Complete |
| **3. Build** | `stage-3/core-and-ui` | 3A: Next.js static-export scaffold + 11 pure domain modules (`src/domain/`); 3B: 4 Light-Mode FinTech SaaS routes, responsive shell, offline service worker | [stage-3-build.md](stage-3-build.md) | Complete |
| **4. Test** | `stage-4/test-suite` | 8 Vitest suites (88 tests covering T01–T57 + 3 seeded property tests x 200 cases), headless Chrome checks (T58–T59), offline favicon fix | [stage-4-test.md](stage-4-test.md) | Complete |
| **5. Review** | `stage-5/review-fixes` | Adversarial security, accounting, subpath offline & WCAG contrast hardening + 3 new regression suites (+22 tests, total 110 tests) | [stage-5-review.md](stage-5-review.md) | Complete (PR links pending push) |
| **6. Document** | `stage-6/docs-and-evidence` | `README.md`, 4 real Light-Mode production screenshots (`docs/screenshots/`), Mermaid architecture diagram, master `EVIDENCE_PACK.md` | [stage-6-document.md](stage-6-document.md) | Complete |
| **7. Ship** | `stage-7/ship` | Live Cloudflare Workers Static Assets deployment (`https://tillaudit.rung81shop-854.workers.dev`) + HTTP 200 smoke verification across all 5 endpoints + GitHub Pages subpath readiness | [stage-7-ship.md](stage-7-ship.md) | Complete |
| **8. Automate** | `stage-8/automate` | GitHub Actions `ci.yml` (root + subpath builds), `deploy.yml` (GitHub Pages), `automate.yml` (weekly invariant & health audit) + `scripts/audit-invariants.mjs` | [stage-8-automate.md](stage-8-automate.md) | Complete |

---

## 2. Codex Capability Use & Fit

- **`AGENTS.md` Engineering Contract:** Root [`AGENTS.md`](../../AGENTS.md) defines four non-negotiable invariants (integer minor units, double-entry balance, pure deterministic detective, RFC-4180 CSV formula protection), Light-Mode SaaS UI standards, directory map, and four required verification commands.
- **Custom Project Skills (`.agents/skills/`):**
  - [`accounting-invariants`](../../.agents/skills/accounting-invariants/SKILL.md): Reusable audit procedure for safe integer bounds, opening float vs net cash movement, canonical journal verification, and CSV formula neutralization.
  - [`shift-reconcile-check`](../../.agents/skills/shift-reconcile-check/SKILL.md): Reusable verification procedure for all 5 variance detective rules (both signs, competing matches, boundary tolerances, payment gates) and release commands.
- **Primary Implementation via OpenAI Codex Work Mode:** Codex (`GPT-6.2 Astra`) authored Stages 1A, 1B, 2, 3A, 3B, 4, and the Stage 5A hardening fixes & regression suites (11 pure domain modules, 4 static routes, 16 UI components, 11 Vitest suites totaling 110 tests).
- **Stacked Stage Branches:** Clean linear stage branches (`stage-1/understand` through `stage-8/automate`) enable isolated pull requests and GitHub `@codex review` workflows.

---

## 3. Model & Reasoning-Effort Discipline

Reasoning effort was matched deliberately to task complexity rather than running maximum effort on boilerplate:
- **`low` effort:** Repository bootstrap, `.gitignore`, `LICENSE`, and evidence table scaffold (Step 1A).
- **`medium` effort:** UI components & client shell on top of a verified domain engine (Step 3B) and executing the pre-specified 59-case test matrix (Stage 4).
- **`high` effort:** Domain problem analysis & `AGENTS.md` contract (Step 1B), full TypeScript & algorithm specification + custom skills (Stage 2), pure accounting & variance detective engine (Step 3A), and adversarial security/subpath/accounting hardening review (Step 5A).
- **Local CLI / Maintainer operations (`N/A`):** Deterministic static screenshot capture (Stage 6), Cloudflare Workers Wrangler deployment (Stage 7), and GitHub Actions workflow configuration (Stage 8).

**Execution note:** OpenAI Codex Work Mode (`GPT-6.2 Astra`) authored Stages 1A through 5A (domain specification, `AGENTS.md`, custom skills, 11 domain modules, 4 UI routes, 110 Vitest tests, and hardening fixes) across deliberate `low`, `medium`, and `high` reasoning efforts before reaching workspace credit limits. Operational release steps (screenshot capture, Cloudflare Workers deployment, and GitHub Actions YAML setup) were completed locally by the solo maintainer via standard CLI tooling (`chrome`, `wrangler`, `npm`), with every tool, model and effort level recorded factually in [`docs/evidence/reasoning-log.md`](reasoning-log.md).

---

## 4. Working Result & Engineering Craft

- **Verification Commands:** `npm run lint` (0 warnings/errors), `npm run typecheck` (`strict: true`, `noUncheckedIndexedAccess: true`, 0 errors), `npm run test` (**11 suites / 110 tests passed**, including 600 seeded property assertions with seeds `55001`, `56001`, `57001`), and `npm run build` (4 static routes exported to `out/` + offline service worker manifest).
- **Real Defects Caught & Fixed:**
  1. Embedded app icon in `src/app/layout.tsx` to eliminate 6 offline `/favicon.ico` requests (verified **0 server requests** offline in headless Chrome).
  2. Added `prepareRestore`/`confirmRestore` with TOCTOU guard so corrupted `localStorage` cannot trap a cashier out of backup recovery.
  3. Fixed multi-receipt payment evidence so each new receipt records its own amount instead of duplicating the combined total.
  4. Deep-cloned verified revisions via `structuredClone` to prevent cross-revision mutation.
  5. Scoped service worker caches to `self.registration.scope` and added `public/.nojekyll` for subpath hosting.
  6. Raised input border (`#758395`, `>= 3:1`) and placeholder (`#56677a`, `>= 4.5:1`) contrast on white cards.

---

## 5. Problem Worth Solving & Originality

Frontline shift workers across retail, hospitality and fuel/EV stations reconcile tills every shift. TillAudit solves a real daily financial pain point without inventing a fake AI wrapper or requiring paid APIs: deterministic integer math, evidence-linked variance diagnostics, and balanced double-entry accounting run locally in any modern browser.
