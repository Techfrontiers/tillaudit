# Stage 8 automation evidence

## Objective

Automate continuous verification, GitHub Pages publishing, and scheduled weekly accounting-invariant and repository-hygiene audits using GitHub Actions.

## Workflows and scripts

| File | Trigger | Purpose |
| --- | --- | --- |
| `.github/workflows/ci.yml` | `push` (`main`, `stage-*`), `pull_request` (`main`) | Runs `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test`, root `npm run build`, and subpath `NEXT_PUBLIC_BASE_PATH=/tillaudit npm run build`. |
| `.github/workflows/deploy.yml` | `push` (`main`), `workflow_dispatch` | Verifies tests, builds the static export under `/tillaudit`, and publishes `./out` to GitHub Pages via `actions/deploy-pages@v4`. |
| `.github/workflows/automate.yml` | Weekly schedule (`0 2 * * 1`), `workflow_dispatch` | Runs lint, typecheck, `npm run audit:invariants` (writing a Markdown report to `$GITHUB_STEP_SUMMARY`), and a non-blocking production `npm audit` summary. |
| `scripts/audit-invariants.mjs` | Local (`npm run audit:invariants`) & GitHub Actions | Executes the full 110-test Vitest + 600-case property suite, verifies `src/domain/` has zero browser/React imports, verifies Worldwide English hygiene across tracked files, and verifies `public/.nojekyll`. |

## Local verification

| Command | Exit | Observed result |
| --- | ---: | --- |
| `npm run lint` | 0 | No ESLint warnings or errors. |
| `npm run typecheck` | 0 | Strict TypeScript checking passed. |
| `npm run test` | 0 | 11 test files passed, 110 tests passed (including 600 seeded property assertions). |
| `npm run build` | 0 | All 4 routes prerendered and exported; offline worker prepared. |
| `npm run audit:invariants` | 0 | All 4 automated audit checks passed (Vitest suite, pure domain isolation, English hygiene, `.nojekyll`). |
