# Stage 3 build evidence

## Architecture

Step 3A supplies checked minor-unit arithmetic, independent payment reconciliation, deterministic evidence ranking, revision-based review, canonical journals and validated CSV and backup formats in `src/domain/`. Step 3B connects those functions to four statically exported App Router pages. The client passes signed amounts and evidence back to the domain for every calculation and review decision.

The shift provider holds the active close separately from personal history. A preset or built-in sample can be opened and reviewed without writing personal history. A personal save validates the complete backup before writing `tillaudit.history.v1`. Restore previews the replacement count, requests confirmation, performs one storage write and then updates the visible history. Failed writes preserve the previous history. The build prepares a versioned cache of local assets and route files for offline navigation and reload on a secure origin after the first successful cache installation.

## File inventory

| Location | Files and responsibilities |
| --- | --- |
| `src/app/` | `layout.tsx`, `globals.css`, `page.tsx`, `detective/page.tsx`, `journal/page.tsx`, `history/page.tsx` provide the shell and four pages. |
| `src/app/` | `ShiftProvider.tsx`, `history-store.ts`, `offline-worker.js` manage client state, storage, downloads and offline reads. |
| `src/components/` | `Navigation.tsx`, `OfflineAccess.tsx`, `ui.tsx` provide navigation, cache registration and shared presentation. |
| `src/components/` | `PresetBar.tsx`, `ShiftForm.tsx`, `CashCount.tsx`, `PaymentEvidence.tsx`, `PaidOutList.tsx`, `CloseSummary.tsx` support shift entry and reconciliation. |
| `src/components/` | `EvidenceCard.tsx`, `RemainderBar.tsx`, `ReviewBlockers.tsx`, `JournalTable.tsx` support detective review, verification and handover. |
| `src/components/` | `HistoryList.tsx`, `VarianceTrend.tsx`, `BackupControls.tsx` keep history and trends separate by source and currency. |
| Build and evidence | `scripts/prepare-offline.mjs`, `package.json`, `tsconfig.json`, `docs/evidence/stage-3-build.md`, `docs/evidence/reasoning-log.md`. Next.js also generates `next-env.d.ts` and the incremental compilation cache. |

## Interface

The application uses local system fonts, tabular numerals, a light grey canvas, white cards, thin borders, indigo actions and teal verification labels. Shortages and overages have text labels. The navigation changes from a fixed sidebar to four labelled bottom tabs below 768 px. The close summary stays alongside the desktop form and above the mobile navigation. The print stylesheet shows the eligible handover and removes navigation and actions.

## Verification

| Check | Observed outcome |
| --- | --- |
| `npm run lint` | Exit 0. No lint warnings or errors. Next.js printed a deprecation notice for the lint command. |
| `npm run typecheck` | Exit 0. Strict TypeScript checking passed. |
| `npm run build` | Exit 0. All four routes were prerendered and exported. The offline cache preparation completed. |
| `npm run test` | Pending Stage 4. |

A headless Chrome session served the production export on loopback. It saved a personal draft, confirmed an empty drawer and recorded zero amounts with independent references for all three non-cash methods. After the offline cache took control, the browser disconnected, navigated to the detective, verified the journal, signed off and opened history. The CSV action became available on the signed shift. History showed one personal close and five separate samples. Opening a sample preserved the saved close. Reloading offline reopened the signed personal shift. At a viewport width of 375 px, the history page had no horizontal overflow.

The same workflow checked backup replacement. Cancelling the preview, supplying malformed content and simulating a quota exception each preserved the previous stored document. A confirmed empty backup replaced personal history while leaving five samples visible. Restoring the saved backup brought back the personal close.
