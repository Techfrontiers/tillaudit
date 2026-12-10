# TillAudit problem discovery

## Problem statement and target users

At handover, a cashier must answer two questions: how much cash should be in the drawer, and what evidence explains any difference? The sales total alone answers neither. It includes non-cash payments, excludes the opening float, and can remain correct even when a sale is recorded against the wrong payment method. A shift worker may be asked to cover an unexplained shortage personally. A discrepancy is evidence for review; it does not establish fault or a debt owed by the worker.

| Industry | What the worker reconciles | A discrepancy worth investigating |
| --- | --- | --- |
| Mini-Mart & Retail | Register totals by payment method, counted notes and coins, redeemed coupons, and petty cash receipts | A supplier was paid from the drawer. The receipt exists, but the payment is missing from the shift record. |
| Cafe & Restaurant | Closed bills, split payments, card batch totals, QR confirmations, and the float passed to the next shift | A split bill was closed entirely as cash. The drawer is short by the amount collected by card. |
| Fuel & EV Station | Cashier or terminal totals for fuel sales and charging sessions, payment records, and shift cut-off times | A session appears on the meter report in one shift and on the payment report in the next. Litres and kilowatt-hours need a priced sales record before comparison with money. |

The cashier records what was counted. The shift lead checks exceptions against receipts and payment records. The bookkeeper needs the reviewed figures and a balanced journal that can be traced back to the close.

### Establish the comparison before looking for causes

Use one till, shift interval, and currency per close. Take the sales total, tax and expected payment split from the POS or priced meter report. Independently count the drawer and collect comparable gross payment evidence for the same interval: confirmed bank or QR payments, card batch receipts, and redeemable vouchers. A later bank deposit net of fees is a different measure. A coupon that reduces the sale price is a discount; only a reimbursable voucher represents a receivable.

- Expected closing cash = opening float + recorded net cash sales - recorded cash paid-outs. Net cash sales include cash refunds once. A paid-out is a separate documented cash expense.
- Cash variance = counted closing cash - expected closing cash. A negative value is a shortage; a positive value is an overage.
- For each non-cash method, variance = independently evidenced amount - expected POS amount. Missing evidence means the method is unverified. Enter zero only when the evidence supports zero.
- A cash shortage and card overage can cancel in the grand total. Preserve the signed difference for each method. Retain the original count and source references when a reviewer confirms a correction.

## Why existing solutions fail

A paper close sheet can expose a difference but leaves the worker to search receipts by hand. A spreadsheet can perform the arithmetic, yet copied formulas, inconsistent signs and binary floating-point drift can change the result of an exact comparison. A displayed difference of zero can conceal a fractional residue. Neither a blank worksheet nor a paper form supplies an evidence trail for a proposed explanation.

An integrated POS or ERP can reconcile payments, but licensing, deployment and dependence on a vendor's payment records can put that workflow beyond a small operator. A worker closing a till with a register printout and a separate card terminal needs a tool that accepts both sources without replacing either system.

## Why deterministic engineering

Every amount must be reproducible from entered values, currency precision and explicit rules. Parse decimal text directly into integer minor units. Derive tax and revenue from the supplied sales breakdown, and require their sum to equal gross sales. The same inputs and rule settings must return the same signed differences, candidate order and journal lines.

Run reconciliation in the browser, offline after the application is available locally. Counting, investigation, posting and export must work without a network request, model service or API key. No AI model estimates a missing amount or chooses an explanation. A match shows the arithmetic and the supporting records so a person can confirm or dismiss it.

## Cash variance detective taxonomy

Evaluate the signed cash variance in minor units. Skip zero variance. Multiple rules may describe the same shortage. Keep competing matches visible with their evidence and any unexplained remainder; if none fit, report the amount as unexplained.

| Candidate cause | Deterministic test | Evidence shown to the reviewer |
| --- | --- | --- |
| Transposition error | Screen for an absolute difference divisible by 9. Compare normalized digit strings of plausible recorded and source amounts. Swapping two different digits must reproduce the other amount and explain the signed difference. | Show both amounts, the swapped digits and the relevant records. For example, 5,400 recorded against 4,500 evidenced gives -900. Divisibility alone cannot identify a pair. |
| Tender swap / misallocation | Compare a cash shortage with a positive Bank/QR, card or voucher difference, and check the reverse signs for a cash overage. Flag an exact offset or a residual within an explicitly configured minor-unit tolerance. | Show both payment methods, signed differences and residual. A cash difference of -500 and card difference of +499 leave -1 even if the tolerance permits the match. |
| Duplicate entry / missing paid-out or voucher | Compare the absolute difference with one or two times a nonzero paid-out, voucher or bill amount. Check the direction against the proposed omission or duplicate and, where available, compare receipt references. | A -700 difference and an unrecorded cash expense receipt for 700 support a missing paid-out. List all matching references; an amount or double-amount match alone cannot prove duplication. |
| Opening float omission / double-count | Compare the absolute difference with the nonzero opening float or twice its value. Reconcile the recorded float with the handover count and show the effect of correcting its sign or inclusion. | With a float of 5,000, omission from expected cash can produce +5,000; counting it twice in expected cash can produce -5,000. Entering -5,000 instead of +5,000 shifts the expectation by 10,000. |
| Rounding / small-denomination drift | Use the configured cash rounding increment, supported denominations and an explicit small-difference limit. Compare the residual with documented receipt rounding or a plausible denomination count error. | Show the increment, coin or note count, and residual. An exact count of one missing coin is a candidate; a small difference without evidence stays unexplained. Apply no automatic write-off. |

## Double-entry accounting foundation

Post the movement attributable to the shift. The opening float is cash already on hand. Posting the full closing count as new cash would recognise it twice. Debit Cash for the increase from opening to counted closing cash; credit Cash if it decreased. Debit the evidenced clearing and receivable balances for collections and Paid-Out Expense for documented cash expenses. Credit Sales Revenue net of tax and Tax/VAT Payable for the reported tax.

Resolve non-cash discrepancies against source records before posting. For a verified payment-method correction, update the allocation, keep its evidence and recalculate expected cash. For an unresolved non-cash difference or a sales split that does not reconcile to gross, keep the close in review. For a reviewed residual drawer shortage, debit Cash Short & Over; for an overage, credit it. Never use that account to conceal a mismatch in sales, tax or non-cash evidence.

### Worked close in integer minor units

A synthetic USD shift starts with 5,000 in the drawer. Gross sales of 25,200 comprise 10,000 cash, 8,000 Bank/QR, 6,000 card and 1,200 reimbursable vouchers. The verified cash paid-out is 700. Expected closing cash is 14,300. The count is 14,100, leaving a shortage of 200. The cash asset increased by 9,100 during the shift.

| Account | Debit | Credit |
| --- | ---: | ---: |
| Cash | 9,100 | |
| Bank/QR Clearing | 8,000 | |
| Card Receivable | 6,000 | |
| Vouchers Receivable | 1,200 | |
| Paid-Out Expense | 700 | |
| Cash Short & Over | 200 | |
| Sales Revenue | | 24,000 |
| Tax/VAT Payable | | 1,200 |
| **Total** | **25,200** | **25,200** |

Require `Total Debits === Total Credits` in integer minor units on every journal. Each line has one side and a strictly positive safe integer amount. Omit zero-value movements and reject invalid lines or unequal totals before saving or exporting a journal.

## Global multi-currency and one-click industry presets

Support USD (cents), THB (satang), INR (paise) and EUR (cents). Each has 100 minor units per major unit. Currency controls display and precision; the operator selects the denominations and cash rounding policy applicable to the till. Never infer rounding from the currency code alone or combine currencies within a close.

Each one-click preset loads a complete, synthetic shift: Mini-Mart & Retail includes a paid-out receipt, Cafe & Restaurant includes a split-tender bill, and Fuel & EV Station includes a priced meter summary and payment batch. Include the opening float, declared totals, observed counts, currency and shift interval in each. Keep sample shifts separate from a worker's saved close.

## Non-goals and privacy boundaries

No mandatory backend, login, API key, payroll deduction, currency conversion or bank settlement integration. Store close data in browser-local `localStorage`. Clearing site data or losing the browser profile can erase it; anyone with access to that profile may be able to read it. Use synthetic references in presets, tests and documentation. Exclude real organisational data, personal identifiers, payment credentials and secrets.

Provide an RFC-4180 CSV export for spreadsheet review, with formula protection for text fields. Provide a versioned JSON backup for lossless restore of currency, integer amounts, evidence references and review decisions. Validate the full backup before replacing saved data. Keep all exports on the user's device.
