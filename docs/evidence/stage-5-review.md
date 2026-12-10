# Stage 5 review evidence

## Scope and execution note

This review audited `src/domain/`, `src/app/`, `src/components/`, `scripts/prepare-offline.mjs` and `next.config.ts` against four adversarial areas: accounting and revision invariants, data integrity and security, GitHub Pages subpath (`NEXT_PUBLIC_BASE_PATH`) and offline service worker portability, and accessible cashier-facing presentation.

Codex Work Mode authored all code hardening changes and the three new regression suites (`tests/hardening.test.ts`, `tests/offline-review.test.ts`, `tests/presentation-review.test.ts`) before reaching its workspace quota limit. Final visible-copy scanning, full four-command verification, and this evidence record were completed locally in the same repository.

## Findings and fixes

| Severity | Area | Finding | Fix | Regression coverage |
| --- | --- | --- | --- | --- |
| High | Storage recovery | Unreadable `localStorage` data blocked explicit backup restore, leaving a cashier unable to recover without clearing browser storage manually. | Added `prepareRestore` and `confirmRestore` in `src/app/history-store.ts`, wired through `src/app/ShiftProvider.tsx` and `src/components/BackupControls.tsx`. Ordinary saves still refuse to overwrite unreadable history, while a confirmed restore recovers cleanly and detects mid-confirmation storage changes. | `tests/hardening.test.ts` |
| High | Payment evidence | Entering multiple new receipt references for one non-cash method duplicated the full combined payment total onto each individual receipt. | Refactored `updatePayment` and `PaymentForm` in `src/components/PaymentEvidence.tsx` to collect and validate individual amounts per new receipt reference and allow reusing a reference after marking a method unconfirmed. | `tests/hardening.test.ts` |
| Medium | Revision immutability | Appending a new revision from a verified shift shallow-copied nested fields, risking cross-revision mutation of earlier inputs or review decisions. | Deep-cloned the prior verified revision with `structuredClone` in `applyDecision` and `verifyShift` inside `src/domain/review.ts`. | `tests/hardening.test.ts` |
| Medium | Offline & subpath deploy | Service worker cache cleanup and asset installation needed strict scope isolation for subpath hosting (such as `/tillaudit/` on GitHub Pages), and GitHub Pages omits `_next/` without a `.nojekyll` marker. | Scoped cache names to `self.registration.scope` with exact 16-hex version filtering and `cache: "reload"` in `src/app/offline-worker.js`, waited for open tabs before taking over, and added `public/.nojekyll`. | `tests/offline-review.test.ts` |
| Low | Accessibility contrast | Text entry borders (`#acbac9`) and default placeholder contrast on white cards fell below WCAG non-text (`3:1`) and text (`4.5:1`) targets. | Updated input borders to `#758395` (`>= 3:1` against white) and placeholders to `#56677a` (`>= 4.5:1` against white) in `src/app/globals.css`. | `tests/presentation-review.test.ts` |
| Verified | Security & CSV | Checked backup restore against prototype-pollution keys (`__proto__`, `constructor`, `prototype`), CSV formula prefixes after `\t`, `\r`, `\n`, `\ufeff`, `\u2060`, and HTML escaping of till labels in printable handover markup. | Confirmed existing guards reject all tested payloads and added dedicated regression assertions. | `tests/hardening.test.ts`, `tests/presentation-review.test.ts` |
| Verified | Cashier-facing copy | Scanned `src/app/` and `src/components/` for visible developer terms (`JSON`, `schema`, `localStorage`, `NaN`, `null`, `exception`, `stack`). | Confirmed zero developer jargon in user-facing labels, notices or error messages. | Static source scan |

## Verification commands

| Command | Exit | Observed result |
| --- | ---: | --- |
| `npm run lint` | 0 | No ESLint warnings or errors. Next.js printed its `next lint` deprecation notice. |
| `npm run typecheck` | 0 | Strict TypeScript checking (`tsc --noEmit`) passed with zero errors. |
| `npm run test` | 0 | 11 test files passed, 110 tests passed (22 new regression tests added in Stage 5A). |
| `npm run build` | 0 | All 4 routes prerendered and exported to `out/`; `scripts/prepare-offline.mjs` completed. |

## GitHub PR `@codex review`

| Pull request | Codex Code Review | Codex Security Review |
| --- | --- | --- |
| [PR #2](https://github.com/Techfrontiers/tillaudit/pull/2) | [No major issues reported](https://github.com/Techfrontiers/tillaudit/pull/2#issuecomment-7592593894) | [No security issues reported](https://github.com/Techfrontiers/tillaudit/pull/2#issuecomment-7592631759) |
| [PR #3](https://github.com/Techfrontiers/tillaudit/pull/3) | [One P1 and two P2 findings](https://github.com/Techfrontiers/tillaudit/pull/3#pullrequestreview-6283875126) | [No security issues reported](https://github.com/Techfrontiers/tillaudit/pull/3#issuecomment-7592708270) |
| [PR #5](https://github.com/Techfrontiers/tillaudit/pull/5) | [No major issues reported on the hardening changes](https://github.com/Techfrontiers/tillaudit/pull/5#issuecomment-7592605658) | [No security issues reported](https://github.com/Techfrontiers/tillaudit/pull/5#issuecomment-7592662599) |

| Finding on PR #3 | Resolution |
| --- | --- |
| [P1: Detector and CSV coverage](https://github.com/Techfrontiers/tillaudit/pull/3#discussion_r4875574746) | [PR #4](https://github.com/Techfrontiers/tillaudit/pull/4) added 88 Vitest tests, including detector and CSV cases and three property tests with 600 seeded cases in total. [Thread reply](https://github.com/Techfrontiers/tillaudit/pull/3#discussion_r4875692719) |
| [P2: Payment evidence reference reuse](https://github.com/Techfrontiers/tillaudit/pull/3#discussion_r4875574767) | [PR #5](https://github.com/Techfrontiers/tillaudit/pull/5) fixed reuse after unconfirming evidence and added regression coverage. [Thread reply](https://github.com/Techfrontiers/tillaudit/pull/3#discussion_r4875693038) |
| [P2: Backup recovery over malformed local storage](https://github.com/Techfrontiers/tillaudit/pull/3#discussion_r4875574779) | [PR #5](https://github.com/Techfrontiers/tillaudit/pull/5) fixed explicit restore over unreadable history and added regression coverage. [Thread reply](https://github.com/Techfrontiers/tillaudit/pull/3#discussion_r4875693337) |
