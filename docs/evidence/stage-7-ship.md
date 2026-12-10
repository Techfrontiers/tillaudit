# Stage 7 ship evidence

## Deployment summary

`TillAudit` was built as a Next.js static export (`out/`) and deployed to Cloudflare Workers Static Assets with zero backend runtime dependencies, zero login gates, and zero required API keys.

- **Live URL:** `https://tillaudit.rung81shop-854.workers.dev`
- **Deployment command:** `npx --yes wrangler deploy --assets=./out --name=tillaudit --compatibility-date=2026-12-07`
- **Cloudflare Workers Version ID:** `0940569e-107d-4e98-b735-f6fb3a4f6174`
- **Static assets uploaded:** 33 files (50 total assets read from `out/`, including all 4 prerendered routes, `.nojekyll`, and `offline-worker.js`)
- **GitHub Pages readiness:** `next.config.ts` supports `NEXT_PUBLIC_BASE_PATH=/tillaudit`, `public/.nojekyll` preserves `_next/` assets, and `src/app/offline-worker.js` scopes caches to `self.registration.scope` for `https://techfrontiers.github.io/tillaudit/`.

## Live HTTP smoke test

All four application routes and the generated offline service worker were verified over HTTPS after edge propagation:

| Endpoint | HTTP status | Payload size |
| --- | ---: | ---: |
| `/` | 200 | 18,411 bytes |
| `/detective/` | 200 | 11,211 bytes |
| `/journal/` | 200 | 12,198 bytes |
| `/history/` | 200 | 15,611 bytes |
| `/offline-worker.js` | 200 | 2,536 bytes |

## Verification checklist

- [x] Production static export (`npm run build`) succeeded with all four routes prerendered.
- [x] Live deployment succeeded on Cloudflare Workers Static Assets.
- [x] All five live HTTPS endpoints returned HTTP 200 with non-empty HTML/JS payloads.
- [x] Application loads and operates with zero required credentials or API keys.
