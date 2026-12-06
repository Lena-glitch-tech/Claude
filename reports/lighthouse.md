# Lighthouse: Glintfox before / after

Local Dawn-like fixture (tests/fixtures), served by scripts/fixture-server.mjs · mobile (simulated Moto G Power, slow 4G) preset · devtools throttling · median of 5 runs · Lighthouse 12.8.2 · 2026-12-06

| Scenario | Score | Δ | FCP | LCP | TBT | CLS |
|---|---:|---:|---:|---:|---:|---:|
| baseline: no Glintfox | 100 | — | 1297 ms | 1368 ms | 0 ms | 0.000 |
| Christmas · Luxe · all elements | 100 | 0 | 1306 ms | 1371 ms | 28 ms | 0.000 |
| Christmas · Classic · all elements | 100 | 0 | 1298 ms | 1366 ms | 12 ms | 0.000 |
| Christmas · Flat · particles+header+corners | 100 | 0 | 1309 ms | 1387 ms | 28 ms | 0.000 |
| Christmas · Kawaii · all elements + every booster | 99 | -1 | 1296 ms | 1374 ms | 50 ms | 0.046 |
| Halloween · Cartoon · bats + ribbon (daily countdown) | 100 | 0 | 1287 ms | 1384 ms | 16 ms | 0.000 |
| Black Friday · Retro · ribbon+badges | 100 | 0 | 1313 ms | 1376 ms | 30 ms | 0.000 |
| Product page · Christmas · Luxe | 100 | 0 | 1288 ms | 1288 ms | 29 ms | 0.000 |
| baseline: /dawn-product.html | 100 | — | 1298 ms | 1298 ms | 0 ms | 0.000 |

Budget: at most 2 points lost. Worst: -1. ✅ within budget
