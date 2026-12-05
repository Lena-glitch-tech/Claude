# Lighthouse: Glintfox before / after

Local Dawn-like fixture (tests/fixtures), served by scripts/fixture-server.mjs · mobile (simulated Moto G Power, slow 4G) preset · devtools throttling · median of 5 runs · Lighthouse 12.8.2 · 2026-12-03

| Scenario | Score | Δ | FCP | LCP | TBT | CLS |
|---|---:|---:|---:|---:|---:|---:|
| baseline: no Glintfox | 100 | — | 1318 ms | 1372 ms | 0 ms | 0.000 |
| Christmas · Classy · all elements | 100 | 0 | 1295 ms | 1366 ms | 16 ms | 0.000 |
| Christmas · Realistic · all elements | 100 | 0 | 1299 ms | 1377 ms | 4 ms | 0.000 |
| Christmas · Flat · particles+header+corners | 100 | 0 | 1315 ms | 1389 ms | 18 ms | 0.000 |
| Black Friday · Retro · ribbon+badges | 100 | 0 | 1310 ms | 1375 ms | 21 ms | 0.000 |
| Product page · Christmas · Classy | 100 | 0 | 1289 ms | 1289 ms | 16 ms | 0.000 |
| baseline: /dawn-product.html | 100 | — | 1290 ms | 1290 ms | 0 ms | 0.000 |

Budget: at most 2 points lost. Worst: 0. ✅ within budget
