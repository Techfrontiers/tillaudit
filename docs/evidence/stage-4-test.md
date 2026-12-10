# Stage 4 test evidence

All 59 cases in the Stage 4 matrix were exercised. Vitest 3.2.7 ran 88 tests in eight suites for T01 through T57. The two remaining cases were checked in headless Chrome against the static production export served on loopback. All records, amounts and receipt references are synthetic.

## Test results

| Suite | Passed |
| --- | ---: |
| Money and validation | 21 |
| Reconciliation | 3 |
| Detective | 26 |
| Review | 10 |
| Journal | 13 |
| Exports and history storage | 10 |
| Presets and history separation | 2 |
| Accounting properties | 3 |
| Total | 88 |

Shared synthetic inputs live in `tests/fixtures.ts`. Parameterised examples count as separate Vitest tests. Generated examples run inside the three property tests and are excluded from the total of 88.

| Property | Seed | Cases | Independent check |
| --- | ---: | ---: | --- |
| T55 | 55001 | 200 | Compare debit and credit totals with integer sums, cash with count less float, and the posting side with the original signed variance. |
| T56 | 56001 | 200 | Exchange distinct digits, exclude leading zero, verify divisibility by nine and require the correct pair and direction. |
| T57 | 57001 | 200 | Construct canonical decimal text using integer quotient and remainder and recover the exact input in all four currencies. |

## Verification commands

| Command | Exit | Observed result |
| --- | ---: | --- |
| `npm run lint` | 0 | No lint warnings or errors. Next.js printed its command deprecation notice. |
| `npm run typecheck` | 0 | Strict TypeScript checking passed. |
| `npm run test` | 0 | Eight suites passed. All 88 tests passed. |
| `npm run build` | 0 | Four application routes exported and offline cache preparation completed. |

## Browser evidence and correction

T58 ran at 375 and 1,024 CSS pixels. From the skip link, Tab reached each navigation destination and Enter opened it. All four routes fit the viewport width. Tab reached the last paid-out action and hit testing at its centre confirmed that the sticky controls left it accessible.

T59 started with a fresh browser profile. Once the service worker controlled the page, the browser went offline. The cashier saved a personal draft, confirmed an empty drawer and supplied independent references for three zero payments. The detective showed a balanced drawer. Verification and sign-off succeeded. The downloaded CSV contained exactly the nine-column header and a trailing CRLF. History contained one personal close and five examples, and an offline reload reopened the signed personal close.

The first offline run downloaded the CSV but the loopback server still received six requests for `/favicon.ico`. The layout had no explicit icon and the browser requested its default path when navigating. The icon is now embedded in `src/app/layout.tsx`. After rebuilding, the same workflow produced zero additional server requests, including during reload. No domain or history-store correction was required.

The earlier browser restore checks, including quota denial and cancellation, are also recorded in [Stage 3 build evidence](stage-3-build.md).

## Matrix coverage

Each Vitest title includes the corresponding matrix ID. The production browser checks above cover T58 and T59.

| ID | File or method | Scenario and expected result |
| --- | --- | --- |
| T01 | `tests/money.test.ts` | Parse 12, 12.3 and 12.34 for each supported currency. 1,200, 1,230 and 1,234 respectively. |
| T02 | `tests/money.test.ts` | Parse -0.01 and -0.00 for signed fields. Return -1 and canonical zero. |
| T03 | `tests/money.test.ts` | Enter 1.234, NaN, Infinity, 1e2, 1,000 or empty text. Reject each input before branding. |
| T04 | `tests/money.test.ts` | Parse 90071992547409.91 and the next cent. Accept 9,007,199,254,740,991; reject the next cent. |
| T05 | `tests/money.test.ts` | Multiply a safe face by a safe quantity whose product is unsafe. Reject the extended amount. |
| T06 | `tests/money.test.ts` | Sum two valid tender amounts whose subtotal exceeds the safe bound. Return a validation error even if a later subtraction would cancel it. |
| T07 | `tests/money.test.ts` | Render the safe maximum and render 1 minor unit in all currencies. Preserve the final two digits and use the selected currency. |
| T08 | `tests/money.test.ts` | Use negative float, fractional count, duplicate faces or unsupported currency. Reject each at entry and restore. |
| T09 | `tests/reconcile.test.ts` | Start with 5,000, cash sales 10,000 and paid-outs 700; count 14,100. Expected 14,300; signed difference -200. |
| T10 | `tests/reconcile.test.ts` | Enter a confirmed empty count, then leave the count unset. Zero observed vs unknown; only the latter blocks for missing count. |
| T11 | `tests/reconcile.test.ts` | Set non-cash observed to null, then zero with a batch reference. Unknown differs from verified zero; known cash variance survives both. |
| T12 | `tests/detect.test.ts` | Compare recorded 5,400 with source 4,500 for a cash sale at D = -900. Emit a transposition with both references and zero residual. |
| T13 | `tests/detect.test.ts` | Reverse the recorded and source amounts at D = +900. Emit the positive transposition. |
| T14 | `tests/detect.test.ts` | Use D divisible by 9 with three differing digits or equal digits. No transposition. |
| T15 | `tests/detect.test.ts` | Use the same pair for a paid-out instead of a sale. Reverse the predicted sign; reject an otherwise matching wrong direction. |
| T16 | `tests/detect.test.ts` | Cash -500, bank/QR +500; repeat with both signs reversed. Exact tender candidate in each direction. |
| T17 | `tests/detect.test.ts` | Cash -500, card +499, tolerance 1; repeat with card +498. Accept at boundary with residual -1; reject outside. |
| T18 | `tests/detect.test.ts` | Cash +500, vouchers -501, tolerance 1. Accept; residual stays -1, including its sign. |
| T19 | `tests/detect.test.ts` | Cash and card differences have the same sign, or card evidence is absent. No card swap even at large tolerance. |
| T20 | `tests/detect.test.ts` | Missing paid-out of 700, then duplicated paid-out of 700. Match -700 and +700 respectively with the referenced receipt. |
| T21 | `tests/detect.test.ts` | At D = +700 supply a missing cash bill of 350 and duplicate voucher allocation of 700 with negative cash effect. Return both 2x and 1x candidates with distinct IDs. |
| T22 | `tests/detect.test.ts` | Try zero-value and wrong-direction receipt leads. Generate neither candidate. |
| T23 | `tests/detect.test.ts` | At F = 500 test D = +500 and -500. Return compatible omission and double-count sides; show correction to zero. |
| T24 | `tests/detect.test.ts` | At F = 500 test D = +1,000 and -1,000. Identify the expected-side and counted-side sign flips respectively. |
| T25 | `tests/detect.test.ts` | At F = 0 or D = 501 with F = 500, isolate the float rule. No float candidate. |
| T26 | `tests/detect.test.ts` | At increment 5 test unrounded receipt 102 at D = -2 and 103 at +2. Match the receipt and display the signed rounding change. |
| T27 | `tests/detect.test.ts` | Use increment 2 and receipt 101 with D = +1. Round a halfway amount up; return +1. |
| T28 | `tests/detect.test.ts` | Use face 5 at D = +5 and -5, small limit 5; reduce limit to 4. Return one-piece leads in both directions at the boundary; neither above it. |
| T29 | `tests/detect.test.ts` | Use a small difference unsupported by a face or rounding receipt. No rounding lead; preserve the full remainder. |
| T30 | `tests/detect.test.ts` | Shuffle input order for equal residuals across rules and within one rule. Identical ordered candidate IDs and operands for every permutation. |
| T31 | `tests/review.test.ts` | Start D = -500; confirm the card +499 lead then dismiss it. Unexplained moves from -500 to -1 and back to -500; original D remains -500. |
| T32 | `tests/review.test.ts` | Confirm a second competing exact match for the same D. Replace the active confirmation; explained amount is never counted twice. |
| T33 | `tests/review.test.ts` | Correct payment allocation after confirming a cause. Keep the original revision; invalidate previous approvals and rebuild candidates. |
| T34 | `tests/review.test.ts` | Make the expected payment split differ from gross by 1. Remain in review; journal is null. |
| T35 | `tests/review.test.ts` | Make net revenue plus tax differ from gross by 1. Remain in review even if all methods agree. |
| T36 | `tests/review.test.ts` | Use a near or exact tender match with a nonzero card mismatch. Block verification, print and journal CSV until the underlying allocation agrees. |
| T37 | `tests/review.test.ts` | Submit missing non-cash observation or zero without evidence. Cannot verify; absent evidence never becomes a zero difference. |
| T38 | `tests/review.test.ts` | Try posting a confirmed cause with a nonzero D and no signed residual acknowledgement. Block until the current amount is reviewed. |
| T39 | `tests/journal.test.ts` | Post the eight-account discovery fixture after review. Cash debit 9,100; shortage debit 200; each side totals 25,200. |
| T40 | `tests/journal.test.ts` | Increase that fixture's count to 14,500. Cash debit 9,500 and overage credit 200; totals 25,400. |
| T41 | `tests/journal.test.ts` | Set F = 500, P = 200, no sales, count 300 and verified zero tenders. Credit Cash 200, debit Paid-Out Expense 200. |
| T42 | `tests/journal.test.ts` | Set C = F with a fully evidenced idle shift. Omit all zero lines; export only the CSV header. |
| T43 | `tests/journal.test.ts` | Use net refunded card sales -100, net revenue -100 and zero tax. Credit Card Receivable and debit Sales Revenue by 100 each. |
| T44 | `tests/journal.test.ts` | Inject zero, NaN, fraction, invalid side or unbalanced line. Reject the entry before save, export or restore. |
| T45 | `tests/journal.test.ts` | Alter a verified journal by adding equal amounts to debit and credit. Reject even though it balances; canonical regeneration differs. |
| T46 | `tests/review.test.ts` | Sign off twice and then attempt to edit amounts. Return the original signed record; deny modification. |
| T47 | `tests/exports.test.ts` | Export a till label containing a comma, quote and line break. Round-trip the original field; quote doubling, fixed column count and CRLF record endings. |
| T48 | `tests/exports.test.ts` | Prefix each of =, +, - and @ with spaces, tabs or a format character in a text cell. Parsed cell starts with an apostrophe before the original prefix. |
| T49 | `tests/exports.test.ts` | Export a debit of 123 and a till label of -123. Amount cell is numeric 123, credit cell empty; label is protected text. |
| T50 | `tests/exports.test.ts` | Restore a complete valid multi-revision record. Inputs, decisions, currency, policy and validated journal round-trip. |
| T51 | `tests/exports.test.ts` | Mix one valid shift with a bad version, dangling reference or duplicate ID. Reject entire payload; no write. |
| T52 | `tests/exports.test.ts` | Inject a near-integer JSON literal that would round to an allowed integer. Reject before conversion to a JavaScript number. |
| T53 | `tests/exports.test.ts` | Cancel replacement or simulate a storage quota exception. Previous persisted and visible history both survive. |
| T54 | `tests/presets.test.ts` | Open each industry preset and all five history examples alongside a user shift. Sixth history item is personal; sample data stays out of backups and personal trends. |
| T55 | `tests/invariants.test.ts` | Generate bounded signed sales, exact tender splits, paid-outs and valid counts. Every eligible journal balances, matches signed cash movement and has no zero lines. |
| T56 | `tests/invariants.test.ts` | Generate digit swaps of two distinct positions without leading zeros. Difference is divisible by 9; only signed evidence-backed pairs are reported. |
| T57 | `tests/invariants.test.ts` | Generate safe integer amounts and convert to canonical decimal text and back. Recover the same integer across all four currency codes. |
| T58 | Production browser check | Navigate all four routes at 375 px and 1,024 px with the keyboard. Mobile tabs and desktop sidebar expose all destinations; sticky regions leave controls reachable. |
| T59 | Production browser check | Disconnect after loading all static assets and close, review, save and export. Complete the workflow without a network request; reopening history restores the saved close. |
