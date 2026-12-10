# TillAudit

**Shift-Close, Cash Variance Detective & Double-Entry Ledger** — a deterministic, offline-capable web application for frontline cashiers, shift leads and bookkeepers.

- **Local browser operation.** No backend or API keys are required. The production service worker caches the application for offline use after the first successful online load.
- **Deterministic financial engineering:** Exact integer minor-unit arithmetic (`USD`, `THB`, `INR`, `EUR`), a 5-rule variance detective, and an automatic balanced double-entry journal (`Total Debits === Total Credits`).
- **Verification.** Vitest passes 110 tests across 11 files, including three seeded property tests with 200 cases each. The project uses strict TypeScript and checks input and placeholder contrast.

## Quick Links

- **Live Deployment (Cloudflare Workers):** [https://tillaudit.rung81shop-854.workers.dev](https://tillaudit.rung81shop-854.workers.dev)
- **GitHub Pages:** [https://techfrontiers.github.io/tillaudit/](https://techfrontiers.github.io/tillaudit/)
- **8-Stage Codex Evidence Pack:** [`docs/evidence/EVIDENCE_PACK.md`](docs/evidence/EVIDENCE_PACK.md)
- **Contributor Rules & Invariants:** [`AGENTS.md`](AGENTS.md)
- **Engineering Specification:** [`docs/spec.md`](docs/spec.md)

---

## Why TillAudit

At shift handover in mini-marts, cafes, restaurants and fuel/EV stations, cashiers must reconcile counted drawer cash, Bank/QR transfers, card batches, reimbursable vouchers, opening float and cash paid-outs against register or priced meter totals. When a drawer is short or over, paper sheets and ad-hoc spreadsheets fail silently (floating-point rounding drift, missing evidence trails, no balanced journal), often leaving workers to cover unexplained shortages out of pocket.

TillAudit replaces guesswork with pure, auditable accounting math:

1. **One-Click Industry Presets:** Load realistic synthetic shifts for **Mini-Mart & Retail**, **Cafe & Restaurant**, or **Fuel & EV Station** in one click while keeping personal shifts strictly isolated.
2. **Exact-Cent Shift Close & Cash Counter:** Enter decimal text parsed directly into branded integer minor units (`cents`, `satang`, `paise`) with `BigInt` safe-integer boundary validation.
3. **5-Rule Deterministic Variance Detective:**
   - **Transposition Error:** Screens `abs(D) % 9 === 0` and verifies exact two-digit swaps against paired source records.
   - **Tender Swap / Misallocation:** Matches signed cash variance against opposite-sign Bank/QR, card or voucher differences within explicit tolerance while preserving signed residuals.
   - **Duplicate or Missing Record (`1x` / `2x`):** Checks paid-out, bill and reimbursable voucher leads with receipt references.
   - **Opening Float Omission / Double-Count / Sign-Flip:** Tests expected-side and counted-side float hypotheses (`1x` and `2x`).
   - **Rounding / Small-Denomination Drift:** Evaluates configured rounding increments and one-piece denomination count hypotheses without automatic write-offs.
4. **Automatic Balanced Double-Entry Journal:** Generates canonical lines across 8 accounts (`Cash`, `Bank/QR Clearing`, `Card Receivable`, `Vouchers Receivable`, `Paid-Out Expense`, `Sales Revenue`, `Tax/VAT Payable`, `Cash Short & Over`) posting **net cash movement** (`counted - openingFloat`) and enforcing `sum(debits) === sum(credits)` before save or export.
5. **Offline-First History & Safe Exports:** Local persistence under `tillaudit.history.v1`, 5 separated synthetic sample shifts, an accessible SVG Variance Trend chart, a clean Printable Shift Handover Report, RFC-4180 formula-neutralized Journal CSV export, and atomic versioned JSON backup/restore.

---

## Interface Tour (Light-Mode FinTech SaaS)

| Shift Close (`/`) | Variance Detective (`/detective/`) |
| :---: | :---: |
| ![Shift Close](docs/screenshots/shift-close.png) | ![Variance Detective](docs/screenshots/variance-detective.png) |
| **Accounting Journal (`/journal/`)** | **Shift History (`/history/`)** |
| ![Accounting Journal](docs/screenshots/accounting-journal.png) | ![Shift History](docs/screenshots/shift-history.png) |

---

## Architecture

```mermaid
flowchart LR
  Inputs["Shift Inputs, Cash Count & Industry Presets"] --> M
  subgraph Domain["Pure Domain Engine (src/domain/)"]
    M["money.ts + validate.ts"] --> R["reconcile.ts"]
    R --> D["detect.ts (5 Deterministic Rules)"]
    R --> G["review.ts (Revision & Posting Gates)"]
    G --> J["journal.ts (Dr === Cr Invariant)"]
  end
  G --> Client["Next.js Static App Shell + Offline Service Worker"]
  Client --> Storage["localStorage (tillaudit.history.v1)"]
  J --> CSV["RFC-4180 Formula-Safe CSV"]
  J --> Print["Printable Shift Handover Report"]
  Storage --> Backup["Versioned JSON Backup & Atomic Restore"]
```

### Four Non-Negotiable Engineering Invariants

1. **Integer Minor Units Only:** Parse decimal text directly into safe integer minor units; never perform floating-point currency arithmetic.
2. **Double-Entry Balance:** Enforce `sum(debits) === sum(credits)` per journal and currency with strictly positive, single-sided lines and zero-line omission.
3. **Pure Deterministic Detective:** Pure TypeScript variance diagnostics with stable tie-break ordering (`abs(residual)` -> rule order -> ordinal ASCII ID) and full competing-match visibility.
4. **RFC-4180 CSV & Formula Injection Protection:** Neutralize untrusted text fields whose first meaningful character (after Unicode whitespace/control/format characters) is `=`, `+`, `-` or `@` with a leading apostrophe before RFC-4180 quoting and CRLF termination.

---

## Quickstart & Verification

Use **Node.js 22** and **npm** to match GitHub Actions. From the repository root, install the locked dependencies and start the development server.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). For offline use, serve the production export over HTTPS or localhost and allow the service worker to finish caching the app.

Run the verification commands from the repository root.

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run audit:invariants
```

The root build writes the static site to `out/`. To build for GitHub Pages at `/tillaudit/`, use the command for your shell. Both builds write to the same directory.

```bash
NEXT_PUBLIC_BASE_PATH=/tillaudit npm run build
```

```powershell
$env:NEXT_PUBLIC_BASE_PATH = '/tillaudit'
npm run build
Remove-Item Env:NEXT_PUBLIC_BASE_PATH
```

---

## Codex Capabilities & Evidence Trail

The [release verification](docs/evidence/stage-7-ship.md#release-verification) records the HTTP checks for both deployments. GitHub Actions recorded the [CI run](https://github.com/Techfrontiers/tillaudit/actions/runs/48594087075) and [Pages deployment run](https://github.com/Techfrontiers/tillaudit/actions/runs/48594087209) on `main`. The eight stage pull requests were merged into `main` in order using merge commits.

| Stage | Pull request |
| --- | --- |
| 1. Understand | [PR #1](https://github.com/Techfrontiers/tillaudit/pull/1) |
| 2. Plan | [PR #2](https://github.com/Techfrontiers/tillaudit/pull/2) |
| 3. Build | [PR #3](https://github.com/Techfrontiers/tillaudit/pull/3) |
| 4. Test | [PR #4](https://github.com/Techfrontiers/tillaudit/pull/4) |
| 5. Review | [PR #5](https://github.com/Techfrontiers/tillaudit/pull/5) |
| 6. Document | [PR #6](https://github.com/Techfrontiers/tillaudit/pull/6) |
| 7. Ship | [PR #7](https://github.com/Techfrontiers/tillaudit/pull/7) |
| 8. Automate | [PR #8](https://github.com/Techfrontiers/tillaudit/pull/8) |

- **Repository Contract:** [`AGENTS.md`](AGENTS.md)
- **Custom Project Skills:**
  - [`.agents/skills/accounting-invariants/SKILL.md`](.agents/skills/accounting-invariants/SKILL.md)
  - [`.agents/skills/shift-reconcile-check/SKILL.md`](.agents/skills/shift-reconcile-check/SKILL.md)
- **Lifecycle Evidence:**
  - [Stage 1 — Understand](docs/evidence/stage-1-understand.md) ([problem discovery](docs/problem-discovery.md))
  - [Stage 2 — Plan](docs/evidence/stage-2-plan.md) ([specification](docs/spec.md))
  - [Stage 3 — Build](docs/evidence/stage-3-build.md)
  - [Stage 4 — Test](docs/evidence/stage-4-test.md)
  - [Stage 5 — Review](docs/evidence/stage-5-review.md)
  - [Stage 6 — Document](docs/evidence/stage-6-document.md)
  - [Stage 7 — Ship](docs/evidence/stage-7-ship.md)
  - [Stage 8 — Automate](docs/evidence/stage-8-automate.md)
  - [Master Evidence Pack](docs/evidence/EVIDENCE_PACK.md) & [Reasoning Log](docs/evidence/reasoning-log.md)

## License

MIT License — see [`LICENSE`](LICENSE).
