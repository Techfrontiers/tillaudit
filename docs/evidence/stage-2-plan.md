# Stage 2 evidence: Plan

## Objective

Give Stage 3 an implementable contract for a shift close, from raw money text through signed journal export. Give Stage 4 independently checkable fixtures with expected amounts, signs and state transitions.

## Decisions and trade-offs

| Decision | Benefit and cost |
| --- | --- |
| Store signed safe integers in one currency per close; parse decimal text exactly. | JSON remains portable and equality is exact. Values and intermediate results outside the safe range must be rejected. |
| Separate expected payment splits, observed evidence and the opening float. | Missing evidence stays visible and the journal records only cash movement. Operators must enter independent observations even for a verified zero. |
| Rank candidate explanations using explicit evidence and a total ordering. | Results are reproducible. Keep competing matches and require one active explanation per revision to avoid double counting; resolving a second cause requires a new revision. |
| Recheck all payment, tax and journal gates on verification and export. | A cause can be confirmed without prematurely posting a disputed payment. Additional review is necessary for residual cash shortages and overages. |
| Retain revision history and validate the entire backup before one local write. | Restore is all-or-nothing and earlier inputs remain available. Larger histories require more browser storage. |
| Separate sample shifts from personal history and charts. | A user can test each industry without polluting saved totals or backups. Samples need dedicated fixtures. |

## Project skills

The accounting check follows money from input through export. Its worked journal catches errors that can still leave debits equal to credits, including posting the closing balance as new cash. The reconciliation check exercises both signs, competing explanations, tolerance boundaries and the independent payment gate. Keeping the procedures separate lets a reviewer trace a posting error without conflating it with a detective match.

## Artifacts

| File | Change |
| --- | --- |
| `docs/spec.md` | Added domain contracts, rules, review states, journal and transfer formats, four screen layouts, module plan and Stage 4 matrix. |
| `.agents/skills/accounting-invariants/SKILL.md` | Authored and placed the accounting review procedure under `.agents/skills/`. |
| `.agents/skills/shift-reconcile-check/SKILL.md` | Authored and placed the reconciliation review procedure under `.agents/skills/`. |
| `docs/evidence/stage-2-plan.md` | Recorded design decisions, scope and placement status. |
| `docs/evidence/reasoning-log.md` | Replaced the pending Stage 2 row. |

## Verification checklist

- [x] Specify all requested domain contracts and integer boundary behaviour.
- [x] Specify five signed detective rules, deterministic ranking and review semantics.
- [x] Define posting gates, journal validation, CSV protection and atomic restore.
- [x] Map four responsive screens and plan at least forty Stage 4 cases.
- [x] Provide both skill procedures with names, triggering descriptions and checklists.
- [x] Place the two skills under `.agents/skills/`.

The matrix describes future tests. Application build and test results are outside this planning stage.
