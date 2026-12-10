---
name: shift-reconcile-check
description: Verify TillAudit variance rules, review transitions and release checks when changing reconciliation, evidence ranking, payment verification or close workflows.
---

# Check a shift reconciliation

1. Read the rule table and test matrix in `docs/spec.md`. Build a small synthetic shift with independent evidence per method. Record observed minus expected by method before calling the detective.
2. Exercise the fixtures below with both signs. Inspect candidate IDs, signed explained amount, residual and source references. Repeat with shuffled input. Check that result order and amounts are identical.

| Rule | Discriminating fixture |
| --- | --- |
| Transposition | Reverse 5,400 and 4,500. Remove the source pair and verify that divisibility by nine alone produces no match. |
| Tender | Compare cash -500 with card +499 at tolerances 0 and 1, then reverse both signs. Overshoot by one and check the signed residual. |
| Receipt | Match a 700 paid-out at 1x and a 350 bill at 2x. Reverse the omission or duplication and check its cash effect. Keep both applicable leads. |
| Opening float | Use a 500 float with differences of both signs at 500 and 1,000. Inspect the side, proposed correction and new difference. Exclude zero float. |
| Rounding and count | Round 102 down and 103 up at increment 5. Try a one-coin discrepancy at the small limit and one unit outside it. Require evidence before correction. |

3. Dismiss an exact match and confirm a near match. Compare original difference, candidate residual and unexplained remainder. Replace the confirmation and ensure competing hypotheses never consume the same difference twice.
4. Attempt verification with a missing card batch, a one-unit mismatch, a bad sales split and an invalid tax breakdown. Expect an in-review close without a journal in each case. Correct the inputs, acknowledge any remaining cash difference and verify the regenerated journal.
5. From the repository root, run each command below. Capture exit codes, record any failures and rerun affected checks after fixes. If an implementation script does not yet exist, record it as unavailable.

```sh
npm run lint
npm run typecheck
npm run test
npm run build
```

## Completion checklist

- [ ] Cover shortages, overages, zero variance and an unmatched difference.
- [ ] Keep overlapping evidence and test both sides of the tolerance boundary.
- [ ] Distinguish unknown evidence from verified zero and block unresolved non-cash differences.
- [ ] Confirm that a candidate acknowledgement cannot bypass the posting gate.
- [ ] Record the four command outcomes and the relevant evidence without personal data.
