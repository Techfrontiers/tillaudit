# Stage 1 evidence: Understand

## Objective

Define what a shift worker counts, what the source system reports and what a bookkeeper can post. Step 1B delivers the discovery specification and contributor rules; implementation and application tests belong to later stages.

## Decisions and risks

| Decision | Risk addressed | Acceptance example for implementation |
| --- | --- | --- |
| Compare the same shift, till, currency and gross payment basis. | A late card settlement or another shift's meter sale can look like missing cash. | Missing card evidence keeps the close in review. A confirmed zero remains a valid observation. |
| Parse amounts into integer minor units and keep domain rules pure. | Decimal residue or variable external responses could change a close. | Identical inputs return identical amounts, candidate order and journal lines. |
| Support five evidence-linked detective rules with signed differences. | A coincidental amount match can be mistaken for worker fault. | Divisibility by nine without a matching digit pair is insufficient. A near tender offset still shows its residual. |
| Post the change in Cash and separate revenue, tax, clearing, paid-outs and reviewed shortages or overages. | Posting the opening float again inflates cash. A balancing adjustment can conceal unresolved non-cash discrepancies. | The worked close posts 9,100 to Cash and 200 to Cash Short & Over. Both sides total 25,200 minor units. |
| Use a static browser application, local storage and user-controlled exports. | Loss of connectivity, profile deletion or unsafe spreadsheet cells can interrupt or compromise review. | Closing works offline after local loading. A JSON backup restores the close, and CSV text cannot activate a spreadsheet formula. |
| Offer three synthetic industry presets and select currency per close. | Real records could leak through examples, or amounts in different currencies could be added. | A sample opens separately from a saved close and has one currency throughout. |

## Step 1B files

| File | Change |
| --- | --- |
| `docs/problem-discovery.md` | Created the problem definition, detective taxonomy, worked journal and privacy boundaries. |
| `AGENTS.md` | Created engineering, interface, verification and evidence rules for contributors. |
| `docs/evidence/stage-1-understand.md` | Created this stage decision and verification record. |
| `docs/evidence/reasoning-log.md` | Added the Step 1B evidence row alongside the existing Step 1A entry. |

## Document verification checklist

- [x] All three industries, four currencies and five detective categories are specified.
- [x] The worked close distinguishes expected cash, counted cash, asset movement and variance.
- [x] The journal includes all eight specified accounts and balances in integer minor units.
- [x] The contributor guide defines four engineering invariants and four planned verification commands.
- [x] Sample figures are synthetic. The four Step 1B files use English throughout.

Application linting, type checking, unit tests and a static build are implementation checks, outside this documentation step.
