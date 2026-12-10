# Stage 8 automation evidence

## Objective

Automate continuous verification, GitHub Pages publishing, and scheduled weekly accounting-invariant and repository-hygiene audits using GitHub Actions.

## Workflows and scripts

| File | Trigger | Purpose |
| --- | --- | --- |
| [CI](../../.github/workflows/ci.yml) | Push to `main` or `stage-**`, pull request targeting `main` | Installs locked dependencies, runs lint, type checking and the invariant audit, and builds both `/` and `/tillaudit/`. The branch glob includes stage names containing a slash. |
| [Pages deployment](../../.github/workflows/deploy.yml) | Push to `main` or manual dispatch | Runs tests and builds the `/tillaudit/` export. The upload includes `.nojekyll`. Only a run on `main` can publish through the `github-pages` environment. |
| [Weekly audit](../../.github/workflows/automate.yml) | Mondays at 02:00 UTC on the default branch or manual dispatch | Runs lint, type checking, the invariant audit and a non-blocking production dependency audit. |
| [Invariant audit script](../../scripts/audit-invariants.mjs) | `npm run audit:invariants` locally and in Actions | Runs 110 Vitest tests, including three seeded property tests with 200 cases each. Scans for browser and React references in the domain layer and Thai characters in project text, and checks for `public/.nojekyll`. Writes all four results to the console and to `GITHUB_STEP_SUMMARY` when set. |

All three workflows use `ubuntu-latest` and Node.js 22 for project commands. The actions themselves use Node.js 24-compatible releases. CI cancels stale runs for the same ref. Pages uses a single concurrency group and keeps an active deployment running. The weekly audit allows one active run per ref. Jobs that check out the repository have read-only contents access and disable checkout credential persistence. Only the Pages deploy job receives Pages and identity token write access.

GitHub Pages uses GitHub Actions as its publishing source. See the [stage pull request index](../../README.md#codex-capabilities--evidence-trail) and [hosted release verification](stage-7-ship.md#release-verification) for the merge sequence, run results and HTTP checks.

The release runs on `main` are [CI](https://github.com/Techfrontiers/tillaudit/actions/runs/48594087075) and [Deploy to GitHub Pages](https://github.com/Techfrontiers/tillaudit/actions/runs/48594087209). Both the [GitHub Pages site](https://techfrontiers.github.io/tillaudit/) and the [Cloudflare Workers site](https://tillaudit.rung81shop-854.workers.dev) returned HTTP 200.

## Local verification

The commands ran from the repository root on Windows with Node.js 22.24.0 and npm 11.19.1 on 10 December 2026.

| Command | Exit | Observed result |
| --- | ---: | --- |
| `npm run lint` | 0 | No ESLint warnings or errors. |
| `npm run typecheck` | 0 | Strict TypeScript checking passed. |
| `npm run test` | 0 | 110 tests across 11 files, including three seeded property tests with 200 cases each. |
| `npm run build` | 0 | Four application routes exported at the root. Asset URLs, `.nojekyll` and the offline worker were verified in `out/`. |
| `npm run audit:invariants` | 0 | All four checks passed and the script wrote the GitHub Actions step summary. |
| `NEXT_PUBLIC_BASE_PATH=/tillaudit npm run build` | 0 | The equivalent PowerShell build produced all four application routes with the subpath asset prefix, `.nojekyll` and the offline worker. |

All three workflows passed actionlint. The action manifests confirmed support for the Node.js 24 action runtime and the Pages upload setting for hidden files. A synthetic audit run from a separate working directory with spaces in its paths preserved a child exit code of 7 and recorded two failed and two passed checks in the step summary. The hosted Ubuntu runner and GitHub Pages deployment were outside the local run.
