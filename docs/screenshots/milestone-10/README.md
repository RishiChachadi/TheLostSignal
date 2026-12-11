# Milestone 10 — Cold Storage Visual & Benchmark Evidence

All captures were rendered on **Intel(R) HD Graphics 4400 (HSW GT2)** via Chrome WebGL2 production preview (`1280 × 720`, mobile `390 × 844`).

## Captured Views

- `01-hero-terrace.png` — Sheltered concrete terrace overlooking the exterior stair, departure tunnel, snow drifts, and alpine ridge.
- `02-mountain-panorama.png` — Wide valley panorama with distant conifer silhouettes, opposite-cliff research outpost, and cable-car pylons.
- `03-reverse-exterior.png` — Lower overlook looking north-west back up the 18-step snow-edged staircase toward the pier-supported terrace and warm-lit archive windows.
- `04-snow-staircase.png` — Descending view down the exterior staircase toward the wooden observation bench.
- `05-archive-interior.png` — Warm timber-ceilinged Main Archive Room looking south-east through the frosted 6-pane window past the work desk and brass lamp.
- `06-frosted-window.png` — Close-up of the frosted 6-pane industrial glazing glowing with warm interior archive light.
- `07-restoration-before.png` / `08-restoration-after.png` — Restoration Workstation before and after thawing the frost-rimmed reel.
- `09-frozen-vault.png` — Cool blue-lit Frozen Records Storage Vault.
- `10-observation-bench.png` — Seated observation overlook (`OVERLOOK · COLD STORAGE`) with `Stand up` control.
- `11-arrival-threshold.png` / `12-departure-tunnel.png` — Arrival threshold (to Memory Tide) and timber-framed Departure Tunnel (to The Anomaly).
- `13-quality-low.png`, `13-quality-standard.png`, `13-quality-high.png` — Matched preset comparison.
- `16-mobile-overlook.png` — Mobile (`390 × 844`) touch HUD layout.

## Native Intel HD Graphics 4400 Frame Pacing (`benchmark.json`)

| Preset | Triangles | Geometries / Textures | Frames | Median | p95 | p99 | >25 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Low | 18,648 | 20 / 6 | 241 | 16.7 ms | 16.7 ms | 16.8 ms | 0 |
| Standard | 32,712 | 20 / 14 | 241 | 16.7 ms | 16.7 ms | 16.8 ms | 0 |
| High | 33,812 | 20 / 16 | 222 | 16.7 ms | 33.3 ms | 33.4 ms | 19 |
