# Milestone 10A.1 — Alpine Landscape & Atmospheric Production Evidence

Matched captures compare the M10 baseline (`4d9a143`) against M10A.1 on **Intel(R) HD Graphics 4400 (HSW GT2)** via Chrome WebGL2 production preview (`1280 × 720`).

## Visual Comparisons

- `before-hero-terrace.png` -> `01-after-hero-terrace.png` — 3-layer alpine skyline, lavender-pink horizon dusk, grounded opposite-cliff research outpost + dual-cable tramway, clustered spruce groves, and irregular terrace snow fillets.
- `before-mountain-panorama.png` -> `02-after-mountain-panorama.png` — Expanded multi-ridge glacial valley with readable shaded snow, rock/snow micro-detail, and distant aerial haze.
- `before-reverse-exterior.png` -> `03-after-reverse-exterior.png` — Cantilevered terrace piers, warm archive window glow, timber ceiling overhang, and 18-step exterior staircase.
- `before-snow-staircase.png` -> `04-after-snow-staircase.png` — Snow-edged exterior staircase descending to the lower overlook bench and warm caged lamp pool.
- `before-observation-bench.png` -> `05-after-observation-bench.png` — Seated overlook (`Stand up`) framing the mountain valley, outpost beacon, and conifer groves.
- `before-exterior-windows.png` -> `08-after-exterior-windows.png` — Frosted 6-pane archive windows glowing warmly across the exposed terrace path.
- `06-after-terrain-closeup.png` / `07-after-forest-detail.png` — Alpine ridge micro-detail and clustered 3-tier snow-dusted conifer groves.
- `09-after-cinematic-clean.png` — Clean terrace composition without diagnostics or movement prompts.
- `10-quality-low.png`, `10-quality-standard.png`, `10-quality-high.png` — Matched preset comparison.

## Native Intel HD Graphics 4400 Benchmarks (`benchmark.json`)

| Preset / Run | Triangles | Geometries / Textures | Duration | Frames | Median | p95 | p99 | >25 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Low (5-min sustained) | 31,016 | 21 / 7 | 300,008 ms | 18,002 | 16.7 ms | 16.7 ms | 16.8 ms | 0 |
| Standard (spot) | 56,304 | 21 / 15 | 6,008 ms | 348 | 16.7 ms | 16.8 ms | 33.4 ms | 13 |
| High (spot) | 60,224 | 21 / 17 | 6,016 ms | 337 | 16.7 ms | 33.3 ms | 33.4 ms | 24 |
