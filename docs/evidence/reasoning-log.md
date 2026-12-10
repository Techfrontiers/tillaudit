# TillAudit development evidence

Record Codex usage across the project's eight stages. Add a row for each completed task and replace pending entries as the work progresses.

| Date | Stage | Task | Tool/Surface | Model | Reasoning Effort | Rationale | Artifacts / Commit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-10 | 1 (Step 1A) | Set up the repository files and evidence log | Codex Work Mode | `<FILL_MODEL_NAME>` | low | Repository setup, ignore rules, and the initial evidence table are routine scaffolding tasks with few design decisions. | `.gitignore`, `LICENSE`, `docs/evidence/reasoning-log.md` |
| 2026-12-10 | 1 (Step 1B) | Define shift reconciliation, accounting rules and contributor guidance | Codex Work Mode | `<FILL_MODEL_NAME>` | high | The five candidate causes can overlap. Distinguishing evidence from inference and reconciling cash movement, tax and clearing balances requires careful cross-checking. | `docs/problem-discovery.md`, `AGENTS.md`, `docs/evidence/stage-1-understand.md`, `docs/evidence/reasoning-log.md` |
| 2026-12-10 | 2 (Plan) | Specify reconciliation, posting, data transfer and project review procedures | Codex Work Mode | `<FILL_MODEL_NAME>` | high | Signed variance hypotheses, revision-specific posting gates and restore validation must agree across the domain, interface and test fixtures. | `docs/spec.md`, `.agents/skills/accounting-invariants/SKILL.md`, `.agents/skills/shift-reconcile-check/SKILL.md`, `docs/evidence/stage-2-plan.md` |
| 2026-12-10 | 3 (Step 3A) | Configure the project and implement the pure shift accounting engine | Codex Work Mode | `<FILL_MODEL_NAME>` | high | Signed cash movements, evidence ranking and canonical posting must agree across review, export and restore. | `package.json`, `next.config.ts`, `tsconfig.json`, `tailwind.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `vitest.config.ts`, `src/domain/{types,money,validate,reconcile,detect,journal,review,csv,backup,presets,index}.ts`, `docs/evidence/reasoning-log.md` |
| 2026-12-10 | 3 (Step 3B) | Build four offline-capable shift workflow pages | Codex Work Mode | `<FILL_MODEL_NAME>` | medium | The interface must preserve source isolation, evidence gates and saved history across edits, offline navigation and failed restores. | `src/app/`, `src/components/`, `scripts/prepare-offline.mjs`, `docs/evidence/stage-3-build.md` |
| 2026-12-10 | 4 (Test) | Verify the 59-case matrix with deterministic properties and browser checks | Codex Work Mode | `<FILL_MODEL_NAME>` | medium | Independent signed fixtures, storage failure checks and a server request counter exercise the accounting and offline boundaries. | `tests/`, `src/app/layout.tsx`, `docs/evidence/stage-4-test.md` |
| | 5 | Pending | | | | | |
| | 6 | Pending | | | | | |
| | 7 | Pending | | | | | |
| | 8 | Pending | | | | | |
