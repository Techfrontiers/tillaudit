# TillAudit contributor instructions

## Technology

Use Next.js App Router with static export (`output: 'export'`), TypeScript with `strict: true`, Tailwind CSS and Vitest for unit, property and invariant tests. Keep shift operations offline-capable after local loading. Keep the domain independent of the browser, storage and UI.

## Four non-negotiable engineering invariants

1. **Integer minor units only.** Parse decimal input as text into cents, satang or paise. Validate currency precision and safe integer bounds for inputs and intermediate totals. Never use floating-point currency arithmetic. Convert only at the display boundary, and never feed display values back into calculations.
2. **Double-entry balance.** Enforce `sum(debits) === sum(credits)` per journal and currency before persistence or export. Give each line one side and one positive safe integer amount. Omit zero movements and reject zero, negative, fractional, infinite or NaN line amounts.
3. **Pure deterministic detective.** Implement variance detection as a pure TypeScript function. Pass records, currency rules and tolerances explicitly. Return stable, evidence-linked candidates. Unit-test each cause, both directions where applicable, boundaries, competing matches and no-match cases.
4. **RFC-4180 CSV and formula injection protection.** Use consistent columns and CRLF record endings. Double embedded quotes and quote fields containing commas, quotes or line breaks. At every CSV export, prefix untrusted text with an apostrophe if its first meaningful character is `=`, `+`, `-` or `@`, including after leading whitespace or control characters. Apply this before CSV escaping. Emit numeric cells only from validated typed amounts. Test the exported cells, including multiline and quoted text.

## Interface

- Build a light-mode financial application with a `#F5F7FA` background, white cards, thin crisp borders, and deep indigo or teal accents. Use `tabular-nums` for every displayed number. Exclude dark themes, neon effects and glow.
- Use a left sidebar on desktop and a bottom tab bar on mobile. Use worldwide English throughout the interface. Label actions in cashier terms such as "Count cash" and "Review difference". Keep developer terminology off all user-facing screens, including errors and empty states.

## Planned directory map

| Path | Responsibility |
| --- | --- |
| `src/domain/` | Money parsing, reconciliation, detective rules and journal validation |
| `src/components/` | Accessible forms, navigation and reusable presentation components |
| `src/app/` | App Router routes, layouts and client-side workflow integration |
| `tests/` | Vitest unit, property and invariant tests with synthetic fixtures |
| `.agents/skills/` | Project-specific agent workflows |
| `docs/` | Product decisions, contributor evidence and stage records |

## Verification

Once the application scaffold supplies the scripts, run all four from the repository root. Record outcomes and distinguish checks performed from checks still pending.

```sh
npm run lint
npm run typecheck
npm run test
npm run build
```

## Git, evidence and model discipline

Use a separate branch for each stage. Follow any narrower task limits on Git operations. Never commit `PROJECT_HANDOFF.md`, environment files, credentials or secrets. Use synthetic data and worldwide English for all project content and commit messages.

Update `docs/evidence/reasoning-log.md` for every task. Record the stage, task, tool, verified model name (or `<FILL_MODEL_NAME>`), effort, brief task-level justification and artifact paths or commit. Keep evidence factual; never claim a test, commit or model identity without verification.
