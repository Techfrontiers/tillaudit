# Stage 7 ship evidence

## Deployment summary

`TillAudit` was built as a Next.js static export (`out/`) and deployed to Cloudflare Workers Static Assets with zero backend runtime dependencies, zero login gates, and zero required API keys.

- [Live Cloudflare Workers deployment](https://tillaudit.rung81shop-854.workers.dev)
- **Deployment command:** `npx --yes wrangler deploy --assets=./out --name=tillaudit --compatibility-date=2026-12-07`
- **Static assets uploaded:** 33 files (50 total assets read from `out/`, including all 4 prerendered routes, `.nojekyll`, and `offline-worker.js`)
- **GitHub Pages export.** [Next.js configuration](../../next.config.ts) supports `NEXT_PUBLIC_BASE_PATH=/tillaudit`, [the export marker](../../public/.nojekyll) preserves `_next/` for Jekyll-based hosting, and [the offline worker](../../src/app/offline-worker.js) scopes caches by registration path. The Pages workflow requires GitHub Actions as the Pages publishing source.

## Live HTTP smoke test

On 10 December 2026, all four application routes and the generated offline service worker returned HTTP 200 with the expected HTML or JavaScript content type.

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
- [x] The public application routes and offline worker were accessible without credentials.
