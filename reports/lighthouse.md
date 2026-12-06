# Lighthouse: Glintfox before / after

Local Dawn-like fixture (tests/fixtures), served by scripts/fixture-server.mjs · mobile (simulated Moto G Power, slow 4G) preset · devtools throttling · median of 5 runs · Lighthouse 12.8.2 · 2026-12-06

| Scenario | Score | Δ | FCP | LCP | TBT | CLS |
|---|---:|---:|---:|---:|---:|---:|
| baseline: no Glintfox | 100 | — | 1327 ms | 1421 ms | 0 ms | 0.000 |
| Christmas · Luxe · all elements | 100 | 0 | 1337 ms | 1418 ms | 38 ms | 0.000 |
| Christmas · Classic · all elements | 100 | 0 | 1325 ms | 1424 ms | 35 ms | 0.000 |
| Christmas · Flat · particles+header+corners | 100 | 0 | 1330 ms | 1422 ms | 42 ms | 0.000 |
| Christmas · Kawaii · all elements + every booster | 100 | 0 | 1311 ms | 1385 ms | 65 ms | 0.000 |
| Halloween · Cartoon · bats + ribbon (daily countdown) | 100 | 0 | 1297 ms | 1361 ms | 30 ms | 0.000 |
| Black Friday · Retro · ribbon+badges | 100 | 0 | 1322 ms | 1390 ms | 21 ms | 0.000 |
| Product page · Christmas · Luxe | 100 | 0 | 1304 ms | 1304 ms | 38 ms | 0.000 |
| baseline: /dawn-product.html | 100 | — | 1288 ms | 1288 ms | 0 ms | 0.000 |

Budget: at most 2 points lost. Worst: 0. ✅ within budget
