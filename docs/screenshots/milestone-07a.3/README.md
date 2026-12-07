# Milestone 07A.3 Matched Views and Target-Hardware Data

Matched before-and-after captures compare commit `252278b` (Milestone 07A.2 baseline, `before/`) against the Milestone 07A.3 prop and workstation refinements (`after/`) on native Intel Mesa OpenGL ES 3.2 rendering (`ANGLE (Intel, Mesa Intel(R) HD Graphics 4400 (HSW GT2), OpenGL ES 3.2)`).

## Prop Refinement and GLB Pipeline Summary

- **Workstation furniture & receiver**: Refined office chair cushions, piping, lumbar bracket, armrests, and 5-star caster base (`3,840` triangles inside the existing `chair` footprint); chamfered walnut desk, beveled drawers, and curved pulls (`1,700` triangles); articulated desk lamp with spring arms and turned base (`2,476` triangles); beveled radio bezel, knurled dial collar, knobs, and grounded Bakelite feet (`4,386` triangles total including dynamic parts); paneled archive cabinet with beveled drawer fronts, label plates, and curved pulls (`3,624` triangles); refined mug, notebook, and desk props (`1,896` triangles); and grounded personal props (`1,328` dev / `1,292` prod triangles).
- **External asset screening**: Screened Poly Haven `desk_lamp_arm_01` (~26,000 triangles, clamp-mounted); rejected it for exceeding workstation budget and conflicting with the fixed surface-base lamp origin.
- **GLB import & caching pipeline**: Added [StaticProp.tsx](../../../src/game/rendering/props/StaticProp.tsx) and [Headphones.tsx](../../../src/game/worlds/receiver/Headphones.tsx) with an original zero-texture GLB ([receiver-headphones.glb](../../../src/assets/props/receiver-headphones.glb), `87,220` bytes, `2,338` triangles across `rubber`, `bakelite`, and `hardware` finish slots; grounded at `y >= 0.845` including laid cord and plug) plus a `1,128`-triangle procedural fallback, local-origin asset guard, shared promise/refcounted cache, and GPU resource disposal.

## Matched Views (`1200 × 750`, Low Profile, `1020 × 637` Buffer, 4× MSAA)

| View | Before (`252278b`) | After (`M07A.3`) | Focus |
| :--- | :--- | :--- | :--- |
| Hero | [before/hero.png](before/hero.png) | [after/hero.png](after/hero.png) | Station composition, ambient contrast, and workstation silhouette |
| Workstation | [before/workstation.png](before/workstation.png) | [after/workstation.png](after/workstation.png) | Chamfered desk, pedestal pulls, lamp, receiver, and headphones |
| Chair | [before/chair.png](before/chair.png) | [after/chair.png](after/chair.png) | Rounded upholstery cushions, piping, tubular frame, casters |
| Joinery | [before/joinery.png](before/joinery.png) | [after/joinery.png](after/joinery.png) | Desk bevels, drawer joinery, wire junction box, and lamp base |
| Lamp & Headphones | [before/lamp-headphones.png](before/lamp-headphones.png) | [after/lamp-headphones.png](after/lamp-headphones.png) | Articulated lamp linkage and GLB headphones with grounded cord |
| Receiver | [before/receiver.png](before/receiver.png) | [after/receiver.png](after/receiver.png) | Receiver bezel, knurled dials, feet, and neighboring desk props |
| Active Tuning | [before/active-tuning.png](before/active-tuning.png) | [after/active-tuning.png](after/active-tuning.png) | Live oscilloscope view and tactile knob readability |
| Recovered Display | [before/recovered-display.png](before/recovered-display.png) | [after/recovered-display.png](after/recovered-display.png) | Recovered CRT record and indicator alignment |
| Cabinet | [before/cabinet.png](before/cabinet.png) | [after/cabinet.png](after/cabinet.png) | Beveled drawers, recessed label frames, D-pulls, and folios |
| Artifacts | [before/artifacts.png](before/artifacts.png) | [after/artifacts.png](after/artifacts.png) | Deck, curled receipt, postcard, and grounded desktop contact |

## Native Intel View Counters (`measurements-native.json`)

| View | Before Calls / Tris | After Calls / Tris | Before Median / p95 (ms) | After Median / p95 (ms) | Prop Decode (ms) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `hero` | 34 / 40,346 | 37 / 51,636 | 16.6 / 19.9 | 16.9 / 30.8 | 14.6 |
| `workstation` | 30 / 35,642 | 33 / 46,932 | 16.6 / 24.7 | 16.9 / 25.4 | 6.4 |
| `chair` | 17 / 30,364 | 20 / 40,830 | 16.7 / 21.9 | 16.8 / 29.2 | 4.9 |
| `joinery` | 28 / 30,826 | 31 / 42,116 | 16.8 / 24.5 | 16.9 / 28.8 | 3.7 |
| `lamp-headphones` | 27 / 30,714 | 30 / 41,216 | 16.7 / 18.4 | 16.7 / 25.3 | 3.1 |
| `receiver` | 27 / 30,626 | 29 / 41,016 | 16.7 / 18.2 | 17.05 / 30.6 | 3.1 |
| `active-tuning` | 26 / 30,514 | 26 / 38,678 | 16.6 / 19.4 | 16.75 / 32.5 | 11.5 |
| `recovered-display` | 26 / 30,514 | 26 / 38,678 | 16.6 / 18.5 | 16.9 / 25.0 | 4.1 |
| `cabinet` | 15 / 29,502 | 15 / 35,794 | 16.7 / 18.6 | 16.9 / 32.7 | 4.5 |
| `artifacts` | 30 / 35,642 | 33 / 46,932 | 16.7 / 17.6 | 18.2 / 33.8 | 5.6 |

## Native Intel Production Benchmark (`960 × 600` Viewport, 1.5 Emulated DPR, 4× MSAA)

| Profile | Stage | Buffer | Frames | Median (ms) | p95 (ms) | p99 (ms) | Max (ms) | >25 ms / >50 ms | Long Tasks | Settled Transfer |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `low` (90 s) | Before ([low.json](performance-before/low.json)) | `816 × 510` | 5,986 | 16.7 | 16.8 | 16.8 | 899.9 | 35 / 5 | 1 (214 ms) | 934,121 B |
| `low` (90 s) | After ([low.json](performance-after/low.json)) | `816 × 510` | 5,934 | 16.7 | 16.8 | 16.8 | 116.7 | 5 / 2 | 2 (74, 58 ms) | 1,039,682 B |
| `medium` | Before ([medium.json](performance-before/medium.json)) | `960 × 600` | 2,395 | 16.7 | 16.8 | 33.4 | 66.6 | 67 / 2 | 2 (73, 53 ms) | 2,203,307 B |
| `medium` | After ([medium.json](performance-after/medium.json)) | `960 × 600` | 2,316 | 16.7 | 16.8 | 33.3 | 49.9 | 37 / 0 | 0 | 2,308,868 B |
| `high` | Before ([high.json](performance-before/high.json)) | `1344 × 840` | 2,131 | 16.7 | 33.5 | 66.7 | 233.3 | 483 / 49 | 10 | 2,203,307 B |
| `high` | After ([high.json](performance-after/high.json)) | `1344 × 840` | 2,126 | 16.7 | 50.0 | 83.3 | 116.7 | 548 / 68 | 5 | 2,308,868 B |

- One GLB decode (`87,220` bytes) occurred per session (`13.6 ms` on Low, `11.6 ms` on Medium, `13.8 ms` on High).
- Noticeably higher geometry detail on `high` (`1344 × 840`) remains concentrated during active tuning (`p95 83.3 ms`) while `low` (`p95 16.8 ms`) and `medium` (`p95 16.8 ms`, `0` frames > 50 ms) hold 60 Hz pacing cleanly.

## Audio Output Levels ([audio-levels.json](performance-after/audio-levels.json))

| Signal State | Peak (Full Scale = 1) | RMS (Full Scale = 1) |
| :--- | :--- | :--- |
| `muted` | 0 | 0 |
| `radioMix` | 0.0112 | 0.00321 |
| `stationIdle` | 0.00368 | 0.00212 |
| `inspectionIdle` | 0.00217 | 0.00125 |
| `paper` | 0.00921 | 0.00162 |
| `shuffle` | 0.0187 | 0.00192 |
| `footsteps` | 0.00789 | 0.00217 |
| `postcard` | 0.0295 | 0.00406 |

## Verification

- `npm run typecheck` (`tsc --noEmit`), `npm test` (`vitest run`: 10 test files, 51 tests passed), and `npm run build` (`vite build`: 118 modules, including `dist/assets/receiver-headphones-MQrsyUR3.glb` at `87.22 kB`) passed.
- `PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 npm run test:e2e` passed all 15 active production-preview tests (5 skipped: 1 dev-server-only test, 1 `RECEIVER_AUDIO_REVIEW`-gated test, and 3 `RECEIVER_BENCHMARK`-gated tests).
- Native Intel HD Graphics 4400 `RECEIVER_BENCHMARK=1` and `RECEIVER_AUDIO_REVIEW=1` runs passed and recorded `performance-after/{low,medium,high,audio-levels}.json` against the identical production bundle geometry, materials, and GLB.

