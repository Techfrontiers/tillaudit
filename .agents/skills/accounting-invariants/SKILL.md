---
name: accounting-invariants
description: Check TillAudit money arithmetic, cash movement, journal balance and CSV safety whenever src/domain/ or tests/ changes.
---

# Check accounting invariants

1. Trace each changed amount from text entry or JSON restore through calculation, storage and export. Use the money and journal contracts in `docs/spec.md`. Try a third decimal digit, a safe-limit value and a subtotal that overflows although every operand is safe.
2. Recreate the worked shift in `docs/problem-discovery.md`. Expect closing cash of 14,300, counted cash of 14,100, a Cash debit of 9,100, a Cash Short & Over debit of 200 and totals of 25,200 on both sides. Repeat with an overage and a cash decrease. Check sides independently before comparing totals.
3. Trace journal validation at generation, save, restore and CSV export. Attempt to pass a zero line, a fractional amount and a balanced entry inconsistent with its shift. Verify rejection at the boundary and preservation of saved data.
4. Export a till reference starting with whitespace followed by a formula marker. Parse the CSV back into cells and compare the text, apostrophe, quotes and CRLF boundaries. Repeat for each marker. Confirm amount columns come only from validated numbers.
5. Run the relevant Vitest cases through the project test script. Record the command, fixture, expected result and actual result. If scripts are unavailable, distinguish the document review from an executed test.

## Completion checklist

- [ ] Check all monetary operands and intermediate results with safe integer bounds.
- [ ] Include opening float once in expected cash and exclude it from net cash movement.
- [ ] Debit shortages and credit overages to Cash Short & Over after review.
- [ ] Enforce positive one-sided lines, exact balance and the review gate for journal export.
- [ ] Neutralise untrusted CSV text before escaping and keep typed amount cells numeric.
