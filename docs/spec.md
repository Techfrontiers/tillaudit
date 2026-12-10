# TillAudit implementation specification

## Scope and build order

A cashier closes one till in one currency for one shift. The register or priced meter summary supplies expected amounts; a drawer count and independent payment records supply actuals. A shift lead reviews differences before a bookkeeper receives a journal. All computations and exports work locally after the static application has loaded.

Build the money and input validators first, then reconciliation and detector rules, journal gates, persistence and exports, and finally the four routes. Use strict TypeScript, Next.js App Router with static export, Tailwind CSS and Vitest. Keep the following contracts in the domain layer. Use synthetic, non-identifying references throughout.

## Domain contracts

```ts
type CurrencyCode = "USD" | "THB" | "INR" | "EUR";
declare const minorBrand: unique symbol;
type MinorUnits = number & { readonly [minorBrand]: true };
type PaymentMethodKey = "cash" | "bank_qr" | "card" | "voucher";
type NonCash = Exclude<PaymentMethodKey, "cash">;
type Industry = "retail" | "cafe" | "station";
type ShiftStatus = "draft" | "in_review" | "verified" | "signed_off";
type ISOInstant = string;
type RefId = string;

interface DenominationCount {
  face: MinorUnits;
  quantity: number;
}
interface PaidOutItem {
  id: string;
  receiptId: RefId;
  amount: MinorUnits;
}
interface ReceiptReference {
  id: RefId;
  label: string;
  kind: "bill" | "paid_out" | "voucher" | "handover" | "batch" | "rounding";
  amount: MinorUnits;
}
interface EvidenceTotal {
  amount: MinorUnits;
  receiptIds: readonly RefId[];
}
interface AmountPair {
  id: string;
  recordedId: RefId;
  sourceId: RefId;
  effectOnExpectedCash: 1 | -1;
}
interface ReceiptLead {
  receiptId: RefId;
  kind: "bill" | "paid_out" | "voucher";
  error: "missing" | "duplicate";
  // Change in expected drawer cash when one missing item is recorded.
  cashEffect: 1 | -1;
}
interface CashPolicy {
  denominations: readonly MinorUnits[];
  roundingIncrement: MinorUnits;
  smallLimit: MinorUnits;
  tenderTolerance: MinorUnits;
}
interface ShiftInput {
  shiftId: string;
  tillRef: string;
  currency: CurrencyCode;
  industry: Industry;
  openedAt: ISOInstant;
  closedAt: ISOInstant;
  openingFloat: MinorUnits;
  count: readonly DenominationCount[] | null;
  grossSales: MinorUnits;
  netRevenue: MinorUnits;
  tax: MinorUnits;
  expected: Readonly<Record<PaymentMethodKey, MinorUnits>>;
  observed: Readonly<Record<NonCash, EvidenceTotal | null>>;
  paidOuts: readonly PaidOutItem[];
  receipts: readonly ReceiptReference[];
  comparisons: readonly AmountPair[];
  receiptLeads: readonly ReceiptLead[];
  policy: CashPolicy;
}
interface MethodReconciliation {
  method: PaymentMethodKey;
  expected: MinorUnits;
  observed: MinorUnits | null;
  difference: MinorUnits | null;
}
type RuleId = "transposition" | "tender" | "receipt" | "float" | "rounding";
interface VarianceCandidate {
  id: string;
  rule: RuleId;
  variant: string;
  receiptIds: readonly RefId[];
  // Human-readable calculation uses these labelled integer operands.
  operands: Readonly<Record<string, MinorUnits>>;
  explained: MinorUnits;
  residual: MinorUnits;
}
interface VarianceReport {
  methods: Readonly<Record<PaymentMethodKey, MethodReconciliation>>;
  cashDifference: MinorUnits | null;
  candidates: readonly VarianceCandidate[];
  unexplained: MinorUnits | null;
}
type Account = "Cash" | "Bank/QR Clearing" | "Card Receivable"
  | "Vouchers Receivable" | "Paid-Out Expense" | "Sales Revenue"
  | "Tax/VAT Payable" | "Cash Short & Over";
interface JournalLine {
  account: Account;
  side: "debit" | "credit";
  amount: MinorUnits;
}
interface JournalEntry {
  shiftId: string;
  revision: number;
  currency: CurrencyCode;
  lines: readonly JournalLine[];
}
interface ReviewDecision {
  candidateId: string;
  action: "confirm" | "dismiss";
  receiptIds: readonly RefId[];
  note: string;
}
interface Revision {
  number: number;
  input: ShiftInput;
  decisions: readonly ReviewDecision[];
  residualReview: { amount: MinorUnits; note: string } | null;
}
interface ShiftRecord {
  id: string;
  source: "user" | "sample";
  status: ShiftStatus;
  revisions: readonly Revision[];
  journal: JournalEntry | null;
  signedAt: ISOInstant | null;
}
interface PresetDefinition {
  id: Industry;
  label: string;
  seed: ShiftInput;
}
interface BackupPayloadV1 {
  schemaVersion: 1;
  exportedAt: ISOInstant;
  shifts: readonly ShiftRecord[];
}
```

### Input and arithmetic boundaries

- USD, THB, INR and EUR each use two minor digits. Trim surrounding whitespace; accept ASCII decimal text matching `^-?[0-9]+(?:\.[0-9]{1,2})?$`. Pad the fraction on the right, concatenate digits, read as an integer, then apply the sign. A whole number has fraction `00`. Normalise negative zero to zero. Reject blank text, grouping separators, currency symbols, exponent notation, excess precision, NaN and Infinity.
- Check the integer magnitude before narrowing (for example with `BigInt`). Only a checked constructor may brand a number. Require `Number.isSafeInteger` on every numeric operand, result and intermediate sum, subtraction or product, including denomination extensions, comparison residuals and both journal totals. An out-of-range operation yields a validation error, never a rounded result or silently dropped candidate. For stable aggregation, sort by canonical key first.
- Enforce nonnegative float, receipt magnitudes, denomination quantities, limits and tolerance. Face values, rounding increments, paid-out amounts and revision numbers must be positive. Sales, tax, net tender amounts and comparable batch totals may be signed for net refunds. Reject duplicate face values, unsupported faces, unknown currency, duplicate IDs in each collection and dangling references. A count of `null` is unfinished; an empty confirmed count is zero. A zero non-cash observation still needs at least one independent receipt reference.
- Use unique ASCII IDs comprising letters, digits, underscores or hyphens. Use UTC ISO timestamps with a valid calendar date; require close after open. All evidence belongs to this till, interval and currency. A paid-out must link to a paid-out receipt of equal value; duplicate recorded payments may share one source receipt if their distinct entry IDs are preserved. A receipt lead's kind must match its source. Keep discount coupons out of voucher receivables.
- Format for display only. Split minor digits by integer or string operations so even the safe limit prints exactly; apply locale grouping and currency labels at the view boundary. Never parse formatted output back into the ledger or change existing amounts when the user switches currency. A different currency starts a new close.

### Reconciliation

Let `F` be the opening float, `P` the sum of recorded paid-outs, `C` the sum of face times quantity, and `E` the cash expectation. Use `E = F + expected.cash - P` and `D = C - E`. For each non-cash method `m` compute `N[m] = observed[m].amount - expected[m]`. A missing observation propagates null, including through the cash report if the count is missing. A missing non-cash observation leaves a known cash difference intact. A verified observation is independent gross collection evidence for the same interval; a bank settlement net of fees is insufficient.

## Variance detective

Use a pure `detect(input, decisions): VarianceReport`. Validate before evaluation. Generate no candidates for zero or unknown D. Each hypothesis proposes a signed amount `H` explaining cash variance. Return `explained = H` and `residual = D - H` in every candidate. Preserve each amount, source reference and calculation so a reviewer can reproduce it.

| Rule and input | Candidate condition and calculation | Example in minor units |
| --- | --- | --- |
| Transposition: explicit recorded/source pair for the same cash-affecting item | Require `abs(D) % 9 === 0`. Compare unsigned integer digit strings with equal length and no added leading zeros. Exactly two unequal positions must differ, and exchanging them must reproduce the source. Let `H = effectOnExpectedCash * (source - recorded)`. Emit only for `H === D`. Use +1 for a cash inflow and -1 for a paid-out. | Recorded 5,400 vs source 4,500 for a cash sale gives -900. Reversing the pair gives +900. A multiple of nine without a pair yields no match. |
| Tender swap: each observed non-cash method | Require nonzero N opposite in sign to D. Set `H = -N`, residual `D + N`. Emit when `abs(residual) <= tenderTolerance`, including zero. Evaluate each method separately. Keep the signed residual even when the offset exceeds the cash difference. | D = -500, card +499 leaves -1. D = +500, voucher -501 also leaves -1. Neither match clears a payment discrepancy. |
| Missing or duplicate record: a bill, paid-out or reimbursable voucher lead | For positive receipt magnitude A and multiplier k in {1,2}, compute `H = k * A * cashEffect * errorSign`. Use errorSign +1 for missing and -1 for duplicate. Emit only for H = D. A missing paid-out reduces expected cash, a missing cash bill increases it, and moving a sale from cash to voucher reduces it. Require a lead describing the actual cash effect; a purely non-cash bill has none. Show receipt, operation and multiplier; 2x is a lead to verify two occurrences. | Missing paid-out 700 gives -700; a duplicate gives +700. A missing cash bill of 350 can match +700 at 2x. Keep both competing leads. |
| Opening float: nonzero F and the side of the worksheet affected | Model the proposed correction as `H = changeInExpected - changeInCounted`. Test omission (restore +F), double count (remove F) and sign flip (replace -F with +F, a change of +2F), on either the expected or counted side. Emit only when H = D; retain distinct side and operation. Show old D and corrected `D - H`. These are worksheet hypotheses; a negative actual opening balance is invalid. | For F = 500, expected-side omission gives +500, counted-side omission -500. Expected-side double count gives -500, counted-side double count +500. A sign reversal gives +1,000 or -1,000. |
| Rounding or denomination count: policy and receipts | Require `0 < abs(D) <= smallLimit`. For each rounding receipt representing the unrounded cash sale, compute the nearest multiple of the increment (ties up on the nonnegative receipt magnitude). Set H to rounded minus original; emit only for H = D. For each enabled face, emit a one-piece count hypothesis only if `abs(D) === face`, with H = D. Show the face and count direction; require a recount to correct the drawer. | Increment 5 rounds 102 down to 100 (H = -2) or 103 up to 105 (H = +2). A configured face of 5 can explain either sign at a limit of 5. A small residual alone proves nothing. |

Use these ID templates, with colon reserved as a separator: `transposition:pairId:recordedId:sourceId`, `tender:method`, `receipt:receiptId:error:cashEffect:k`, `float:side:operation`, `rounding:receipt:receiptId` and `rounding:piece:face`. Deduplicate only identical IDs. Rank by ascending absolute residual, then rule order in the table, then by ID using ordinal ASCII comparison. Sort evidence references by ordinal ID. Return every qualifying candidate, including ties; never depend on receipt iteration order, wall time, random values or locale sorting.

For a rounding receipt amount A and increment I, let r = A modulo I. The rounding change is zero when r = 0, -r when r < I - r, and I - r otherwise. This integer comparison also defines the halfway rule without multiplying the remainder or dividing money in floating point. A rounding receipt documents an individual cash sale; do not round the whole shift or apply the rule to card batches.

**Review and remainder.** Initially `unexplained = D`. Dismissing a candidate changes no amount. Confirming one candidate for the current revision gives `unexplained = D - confirmed.explained`; other hypotheses remain visible. Permit one active confirmation per revision to prevent consuming the same cash difference twice. Store at most one current decision per candidate. Switching removes the previous confirmation before setting the new one. Require a nonblank note and at least one valid receipt reference for confirmation; float or denomination hypotheses may use an independent handover or recount receipt. To resolve multiple real errors, apply one evidenced input correction, append a revision and rerun against the new D. Preserve earlier inputs and decisions. A confirmed hypothesis, even with a zero unexplained remainder, never changes the counted drawer, the posting variance D or a payment gate.

## Journal and review gates

Use the latest validated revision. Gate failures have cashier-facing messages identifying the amount or evidence to fix. Store drafts or review records without a journal. Apply the following transition rules at every entry point, including restore.

| Current state and action | Required conditions | Next state and effect |
| --- | --- | --- |
| New close or save incomplete form | Input fields may stay in view state while being typed. Persist only a valid domain snapshot; null observations preserve unfinished counts. | Draft; no journal. |
| Draft or in review: review close | Check count is present, sum of expected methods equals gross sales, and net revenue plus tax equals gross sales. Every non-cash observation, including zero, needs source evidence and exact agreement with its expected method. | Any failure keeps the close in review, with each blocker visible. A tolerance match cannot waive a blocker. |
| Review completed | All preceding gates pass. For nonzero D, require a reviewer note acknowledging the exact signed D on this revision, even if a candidate was confirmed. Generate and validate the journal. | Verified; save revision and journal together. An invalid journal keeps the close in review without a journal. |
| Edit figures or evidence on a verified or open close | Append a new revision; retain prior snapshots. Clear decisions, residual acknowledgement and the current journal on the new revision. | In review; repeat all gates. |
| Sign off a verified close | Recompute gates, journal and totals; require explicit sign-off. | Signed off; capture timestamp and lock figures, decisions and journal. Repeat sign-off returns the existing result. |

Journal rule for a signed amount on its natural side: emit its absolute value on that side if positive, on the opposite side if negative, and omit it if zero. Use the fixed order below.

| Account | Signed amount | Natural side |
| --- | --- | --- |
| Cash | C - F | Debit |
| Bank/QR Clearing | Observed bank/QR | Debit |
| Card Receivable | Observed card | Debit |
| Vouchers Receivable | Observed reimbursable vouchers | Debit |
| Paid-Out Expense | P | Debit |
| Sales Revenue | Net revenue | Credit |
| Tax/VAT Payable | Tax | Credit |
| Cash Short & Over | D | Credit |

Thus a shortage debits Cash Short & Over, an overage credits it and a cash decrease credits Cash. For the discovery fixture, F = 5,000, C = 14,100, P = 700 and E = 14,300. Debit Cash 9,100 and Cash Short & Over 200. Both totals equal 25,200. A count equal to F produces no Cash line. A fully evidenced, zero-activity shift may have an empty balanced journal and a header-only journal CSV.

Validate shift ID, currency, revision and canonical lines against regenerated output. Every line has a known unique account, a single side and a positive safe integer; reject any zero, NaN or invalid side. Accumulate with checked arithmetic and require `sum(debits) === sum(credits)` before saving or exporting any journal, including print and backup. Signed-off inputs are immutable. A failed check cannot replace a previously saved valid record.

## Journal CSV and JSON backup

**Journal CSV.** Permit export only for a verified or signed-off close after revalidation. Use this exact header and one row per canonical journal line:

```text
shift_id,till_reference,closed_at,currency,revision,line_number,account,debit_minor,credit_minor
```

Use UTF-8, commas and CRLF after each record, including the header. Number lines from 1. Only the active amount cell contains a positive base-10 integer; the opposite cell is empty. Revision and line number are checked positive integers too. Never accept user-supplied numeric strings as numeric export values.

For each text field, scan past leading Unicode whitespace and control/format characters (White_Space, Cc and Cf). If the first meaningful character is `=`, `+`, `-` or `@`, prepend a literal apostrophe to the **original** field before escaping. Preserve its original whitespace. Double embedded quotes and surround fields containing commas, quotes, CR or LF with double quotes. Quoting alone cannot neutralise a spreadsheet formula. Print uses escaped text, close identifiers, method totals, original variance, review note and the validated journal.

**Backup and restore.** Store user history as a single versioned JSON document under `tillaudit.history.v1`. Do not persist built-in sample history or include samples in backups. Export every user shift with its revisions, review evidence, policy and current journal. On export validate the entire object. On restore:

1. Read and parse the file into isolated memory. Check exact version 1, explicit allowed fields, arrays, timestamps, enums, record source, unique IDs and chronological revision numbers starting at 1. Validate every revision's shift ID, currency, references, input, policy and decisions; recompute candidates per revision. Reject unknown versions, keys, unsafe numbers and fabricated candidate IDs. Parse integer tokens losslessly or validate their original lexemes before conversion so JSON numeric rounding cannot mask invalid fractions or overflow.
2. Recompute each saved journal and gates from its current revision. Validate the residual acknowledgement and review decisions against that revision. Draft and in-review records require null journal and sign-off time; verified records require a validated journal; signed-off records also require a valid sign-off time at or after close. Require null sign-off time for verified records. Reject the whole payload on any discrepancy, including a balanced but unrelated journal.
3. Show the number of shifts to replace. On confirmation, write the validated snapshot with one `localStorage.setItem`. Only then replace in-memory history. Cancellation, malformed input, storage denial or quota failure leaves the previous data intact. An export or restore never contacts a server.

## Interface and component map

Use a persistent left sidebar on desktop (at least 768 px) and a labelled bottom tab bar on mobile. Keep all four destinations one action away. Use a sticky summary on wide screens and a compact sticky summary above the mobile tab bar; reserve space so neither covers the last input. Use native labelled fields, focus-visible controls, keyboard navigation and text or icons alongside colour for shortages and overages.

| Route and screen | Reading order and components | Primary action and empty state |
| --- | --- | --- |
| `/` Shift Close | `PresetBar` offers Mini-Mart & Retail, Cafe & Restaurant and Fuel & EV Station; `ShiftForm` collects currency, shift interval, float, gross sales, net revenue, tax and tender split; `CashCount` shows denomination, quantity and extended value; `PaymentEvidence` captures bank/QR, card and vouchers; `PaidOutList` attaches receipts. `CloseSummary` shows expected, counted and difference. | "Review difference". An unfinished count reads "Count cash". Presets open in a separate sample close and preserve any saved user draft. |
| `/detective/` Variance Detective | Display a signed difference and `RemainderBar` above ranked `EvidenceCard` items. Show source references, recorded and observed values, hypothesis, proposed correction, and residual. | "Confirm cause" requires a note and evidence. "Rule out" dismisses the selected lead. When none fit, show "No matching evidence" and keep the full remainder visible. |
| `/journal/` Accounting Journal | `JournalTable` shows account, Dr., Cr., totals and a "Balanced" badge only after validation. `ReviewBlockers` lists named payment methods or sales totals needing attention. | "Printable Handover Report" and "Export CSV" are available only for eligible closes. Offer "Review shift" when the journal is blocked. |
| `/history/` Shift History | `HistoryList` separates "Your shifts" from five fixed examples in "Sample shifts". `VarianceTrend` plots signed cash variance against closing time with a zero line and an accessible data table. Filter by currency and source; do not aggregate samples and user shifts. `BackupControls` handles JSON backup and restore. | "Back up shifts" and "Restore shifts". Status labels are "Draft", "In review", "Verified" and "Signed Off". An empty personal list invites "Start a shift"; samples never count toward personal totals. |

**Design tokens.** Background `#F5F7FA`, white cards `#FFFFFF`, crisp 1 px borders `#CAD3DF`, main text `#17283B`, deep indigo `#37368A` for primary actions and teal `#006C68` for verified states. Use `tabular-nums` on every number, including chart ticks and printed totals. Use light surfaces throughout, with no dark mode, glow or neon. Use worldwide English and cashier terms such as "Card total needs checking" in place of internal status codes or implementation errors.

Use fixed synthetic shift IDs, timestamps, policies and amounts for the three presets and five history examples. Include a paid-out receipt in retail, a split bill in the cafe, and a priced meter summary in the station. Seed five history examples covering draft, in review, verified shortage, verified overage and signed off. Keep demo edits in sample state. Static routes hydrate local data on the client; storage failure shows a recoverable message and keeps the open form available for export where eligible. Offline work requires the app's static assets to have loaded; no live dependency may enter the close workflow.

## Planned modules

| Paths | Responsibility |
| --- | --- |
| `src/domain/types.ts`, `money.ts`, `validate.ts` | Contracts, checked operations, text parsing, reference and policy validation |
| `src/domain/reconcile.ts`, `detect.ts`, `review.ts` | Method totals, five pure rules, stable ranking and revision transitions |
| `src/domain/journal.ts`, `csv.ts`, `backup.ts`, `presets.ts` | Canonical postings and invariants, safe exports, versioned validation and synthetic fixtures |
| `src/components/ShiftForm.tsx`, `CashCount.tsx`, `CloseSummary.tsx`, `PresetBar.tsx`, `PaymentEvidence.tsx`, `PaidOutList.tsx` | Close entry and sticky summary |
| `src/components/EvidenceCard.tsx`, `RemainderBar.tsx`, `JournalTable.tsx`, `ReviewBlockers.tsx` | Evidence review and posting |
| `src/components/HistoryList.tsx`, `VarianceTrend.tsx`, `BackupControls.tsx`, `Navigation.tsx` | History, trend, local backup and responsive navigation |
| `src/app/layout.tsx`, `page.tsx`, `detective/page.tsx`, `journal/page.tsx`, `history/page.tsx`, `globals.css` | Static routes and shared light layout; relative names in each row share its first directory |
| `src/app/ShiftProvider.tsx`, `src/app/history-store.ts` | Client state, local storage access and one-write restore; keep browser APIs outside the domain |
| `tests/money.test.ts`, `reconcile.test.ts`, `detect.test.ts`, `review.test.ts`, `journal.test.ts`, `exports.test.ts`, `presets.test.ts`, `invariants.test.ts` | Vitest cases in the matrix below |
| `docs/` and `.agents/skills/` | Product contract, stage evidence and project-specific review procedures |

## Stage 4 test matrix

Each row is a planned acceptance case. Use Vitest for domain, export and state cases. Run bounded generated cases with a recorded seed. Check the last two cases in the exported application as well.

| ID | Area | Fixture or action | Expected result |
| --- | --- | --- | --- |
| T01 | Money | Parse 12, 12.3 and 12.34 for each supported currency. | 1,200, 1,230 and 1,234 respectively. |
| T02 | Money | Parse -0.01 and -0.00 for signed fields. | Return -1 and canonical zero. |
| T03 | Money | Enter 1.234, NaN, Infinity, 1e2, 1,000 or empty text. | Reject each input before branding. |
| T04 | Money | Parse 90071992547409.91 and the next cent. | Accept 9,007,199,254,740,991; reject the next cent. |
| T05 | Money | Multiply a safe face by a safe quantity whose product is unsafe. | Reject the extended amount. |
| T06 | Money | Sum two valid tender amounts whose subtotal exceeds the safe bound. | Return a validation error even if a later subtraction would cancel it. |
| T07 | Money | Render the safe maximum and render 1 minor unit in all currencies. | Preserve the final two digits and use the selected currency. |
| T08 | Input | Use negative float, fractional count, duplicate faces or unsupported currency. | Reject each at entry and restore. |
| T09 | Reconcile | Start with 5,000, cash sales 10,000 and paid-outs 700; count 14,100. | Expected 14,300; signed difference -200. |
| T10 | Reconcile | Enter a confirmed empty count, then leave the count unset. | Zero observed vs unknown; only the latter blocks for missing count. |
| T11 | Reconcile | Set non-cash observed to null, then zero with a batch reference. | Unknown differs from verified zero; known cash variance survives both. |
| T12 | Detect | Compare recorded 5,400 with source 4,500 for a cash sale at D = -900. | Emit a transposition with both references and zero residual. |
| T13 | Detect | Reverse the recorded and source amounts at D = +900. | Emit the positive transposition. |
| T14 | Detect | Use D divisible by 9 with three differing digits or equal digits. | No transposition. |
| T15 | Detect | Use the same pair for a paid-out instead of a sale. | Reverse the predicted sign; reject an otherwise matching wrong direction. |
| T16 | Detect | Cash -500, bank/QR +500; repeat with both signs reversed. | Exact tender candidate in each direction. |
| T17 | Detect | Cash -500, card +499, tolerance 1; repeat with card +498. | Accept at boundary with residual -1; reject outside. |
| T18 | Detect | Cash +500, vouchers -501, tolerance 1. | Accept; residual stays -1, including its sign. |
| T19 | Detect | Cash and card differences have the same sign, or card evidence is absent. | No card swap even at large tolerance. |
| T20 | Detect | Missing paid-out of 700, then duplicated paid-out of 700. | Match -700 and +700 respectively with the referenced receipt. |
| T21 | Detect | At D = +700 supply a missing cash bill of 350 and duplicate voucher allocation of 700 with negative cash effect. | Return both 2x and 1x candidates with distinct IDs. |
| T22 | Detect | Try zero-value and wrong-direction receipt leads. | Generate neither candidate. |
| T23 | Detect | At F = 500 test D = +500 and -500. | Return compatible omission and double-count sides; show correction to zero. |
| T24 | Detect | At F = 500 test D = +1,000 and -1,000. | Identify the expected-side and counted-side sign flips respectively. |
| T25 | Detect | At F = 0 or D = 501 with F = 500, isolate the float rule. | No float candidate. |
| T26 | Detect | At increment 5 test unrounded receipt 102 at D = -2 and 103 at +2. | Match the receipt and display the signed rounding change. |
| T27 | Detect | Use increment 2 and receipt 101 with D = +1. | Round a halfway amount up; return +1. |
| T28 | Detect | Use face 5 at D = +5 and -5, small limit 5; reduce limit to 4. | Return one-piece leads in both directions at the boundary; neither above it. |
| T29 | Detect | Use a small difference unsupported by a face or rounding receipt. | No rounding lead; preserve the full remainder. |
| T30 | Detect | Shuffle input order for equal residuals across rules and within one rule. | Identical ordered candidate IDs and operands for every permutation. |
| T31 | Review | Start D = -500; confirm the card +499 lead then dismiss it. | Unexplained moves from -500 to -1 and back to -500; original D remains -500. |
| T32 | Review | Confirm a second competing exact match for the same D. | Replace the active confirmation; explained amount is never counted twice. |
| T33 | Review | Correct payment allocation after confirming a cause. | Keep the original revision; invalidate previous approvals and rebuild candidates. |
| T34 | Review | Make the expected payment split differ from gross by 1. | Remain in review; journal is null. |
| T35 | Review | Make net revenue plus tax differ from gross by 1. | Remain in review even if all methods agree. |
| T36 | Review | Use a near or exact tender match with a nonzero card mismatch. | Block verification, print and journal CSV until the underlying allocation agrees. |
| T37 | Review | Submit missing non-cash observation or zero without evidence. | Cannot verify; absent evidence never becomes a zero difference. |
| T38 | Review | Try posting a confirmed cause with a nonzero D and no signed residual acknowledgement. | Block until the current amount is reviewed. |
| T39 | Journal | Post the eight-account discovery fixture after review. | Cash debit 9,100; shortage debit 200; each side totals 25,200. |
| T40 | Journal | Increase that fixture's count to 14,500. | Cash debit 9,500 and overage credit 200; totals 25,400. |
| T41 | Journal | Set F = 500, P = 200, no sales, count 300 and verified zero tenders. | Credit Cash 200, debit Paid-Out Expense 200. |
| T42 | Journal | Set C = F with a fully evidenced idle shift. | Omit all zero lines; export only the CSV header. |
| T43 | Journal | Use net refunded card sales -100, net revenue -100 and zero tax. | Credit Card Receivable and debit Sales Revenue by 100 each. |
| T44 | Journal | Inject zero, NaN, fraction, invalid side or unbalanced line. | Reject the entry before save, export or restore. |
| T45 | Journal | Alter a verified journal by adding equal amounts to debit and credit. | Reject even though it balances; canonical regeneration differs. |
| T46 | Review | Sign off twice and then attempt to edit amounts. | Return the original signed record; deny modification. |
| T47 | CSV | Export a till label containing a comma, quote and line break. | Round-trip the original field; quote doubling, fixed column count and CRLF record endings. |
| T48 | CSV | Prefix each of =, +, - and @ with spaces, tabs or a format character in a text cell. | Parsed cell starts with an apostrophe before the original prefix. |
| T49 | CSV | Export a debit of 123 and a till label of -123. | Amount cell is numeric 123, credit cell empty; label is protected text. |
| T50 | Backup | Restore a complete valid multi-revision record. | Inputs, decisions, currency, policy and validated journal round-trip. |
| T51 | Backup | Mix one valid shift with a bad version, dangling reference or duplicate ID. | Reject entire payload; no write. |
| T52 | Backup | Inject a near-integer JSON literal that would round to an allowed integer. | Reject before conversion to a JavaScript number. |
| T53 | Backup | Cancel replacement or simulate a storage quota exception. | Previous persisted and visible history both survive. |
| T54 | Presets | Open each industry preset and all five history examples alongside a user shift. | Sixth history item is personal; sample data stays out of backups and personal trends. |
| T55 | Property | Generate bounded signed sales, exact tender splits, paid-outs and valid counts. | Every eligible journal balances, matches signed cash movement and has no zero lines. |
| T56 | Property | Generate digit swaps of two distinct positions without leading zeros. | Difference is divisible by 9; only signed evidence-backed pairs are reported. |
| T57 | Property | Generate safe integer amounts and convert to canonical decimal text and back. | Recover the same integer across all four currency codes. |
| T58 | Interface | Navigate all four routes at 375 px and 1,024 px with the keyboard. | Mobile tabs and desktop sidebar expose all destinations; sticky regions leave controls reachable. |
| T59 | Offline | Disconnect after loading all static assets and close, review, save and export. | Complete the workflow without a network request; reopening history restores the saved close. |
