# Milestone 07A.5 Matched Views, UI Integration, and 5-Minute Intel Hardware Verification

Matched before-and-after captures compare commit `b99e6d0` (Milestone 07A.4 baseline, `before/`) against the frozen Milestone 07A.5 World 00 (*The Receiver*) build (`after/`) on native Intel Mesa OpenGL ES 3.2 (`ANGLE (Intel, Mesa Intel(R) HD Graphics 4400 (HSW GT2), OpenGL ES 3.2)`).

## Visual, Audio, and Interface Summary

- **Workstation storytelling & patina (`workstation.ts`, `bakedLighting.ts`)**: Added a loose calibration note slip beside the ceramic mug, sharpened pencil with brass ferrule, notebook margin sketch and bookmark slip, slight mug handle rotation, and faint desk coffee ring (`+340` static triangles, zero extra draw calls or textures), alongside subtle lower-slab dampness (`y < 0.42`) and parapet coping weathering (`0.55 <= y <= 0.96`).
- **Station instrument UI (`src/style.css`)**: Unified prompt chips, receiver console readout, archive transmission view, settings, pause menu, mobile controls, and diagnostics around charcoal (`#12161b`), aged cream (`#ece3d0`), warm amber (`#d89a45`), and CRT phosphor (`#67d69e`).
- **Lightweight Photography Mode (`src/game/core/photography.ts`, `WorldCanvas.tsx`, `useGame.ts`, `App.tsx`)**: Hides HUD overlays and reticle, keeps `preserveDrawingBuffer: false` by invoking `gl.render(scene, camera)` synchronously right before `toBlob` / `toDataURL`, and downloads `the-lost-signal-YYYYMMDD-HHMMSS.png` locally with desktop (`P`, `C`, Pause menu) and touch (`Photo`, Pause menu) controls.
- **Audio integration smoothing (`src/game/signal/canyonAudio.ts`)**: Smoothly fades out overlapping active cues during `play()` replacement and awaits master fade-out before disconnecting nodes on `close()`, while keeping synchronous cleanup on inspection/phase transitions and preserving `muted = 0` levels.

## Matched Views (`1200 × 750`, `1020 × 637` Low Buffer, 4× MSAA)

| View | Before (`b99e6d0`) | After (`M07A.5`) | Focus |
| :--- | :--- | :--- | :--- |
| Opening hero (`Low`) | [before/hero.png](before/hero.png) | [after/hero.png](after/hero.png) | Cohesive warm workstation framing concrete canyon, stair, and gas giant |
| Workstation closeup | [before/workstation.png](before/workstation.png) | [after/workstation.png](after/workstation.png) | Calibration slip, pencil, notebook diagram/bookmark, rotated mug, coffee ring |
| Receiver controls (`960 × 600`) | [before/receiver-controls.png](before/receiver-controls.png) | [after/receiver-controls.png](after/receiver-controls.png) | Charcoal/amber/phosphor console UI and active scope readability |
| Recovered transmission (`960 × 600`) | [before/recovered-transmission.png](before/recovered-transmission.png) | [after/recovered-transmission.png](after/recovered-transmission.png) | Restrained recessed phosphor record panel over physical CRT |
| Archive (`960 × 600`) | [before/archive.png](before/archive.png) | [after/archive.png](after/archive.png) | Station dossier typography and brass-accented hierarchy |
| Photography Mode (`1200 × 750`) | — | [after/photo-mode.png](after/photo-mode.png) | Clean unobstructed frame with bottom photography control bar |
| Mobile HUD (`390 × 844`) | [before/mobile.png](before/mobile.png) | [after/mobile.png](after/mobile.png) | Touch stick clearance plus accessible `Photo` and `Pause` actions |
| Planet close-up | [before/planet.png](before/planet.png) | [after/planet.png](after/planet.png) | Preserved M07A.4 gas giant, rings, shadow terminator, and cable framing |
| Original staircase | [before/stair-original.png](before/stair-original.png) | [after/stair-original.png](after/stair-original.png) | Preserved vertical helix and slab patina |
| Transformed staircase | [before/stair-transformed.png](before/stair-transformed.png) | [after/stair-transformed.png](after/stair-transformed.png) | Preserved M05 horizontal anomaly pose and clearance |
| Sealed exit & cabinet | [before/exit.png](before/exit.png) | [after/exit.png](after/exit.png) | Lower-slab weathering around cabinet and bulkhead |
| Flooded passage | [before/passage.png](before/passage.png) | [after/passage.png](after/passage.png) | Subtle damp concrete wall variation leading to south slot |

## Native Intel View Counters (`1200 × 750`, Low `0.85` DPR, `1020 × 637` Buffer, 4× MSAA)

| View | Before Calls / Tris | After Calls / Tris | Before Median / p95 (ms) | After Median / p95 (ms) |
| :--- | :--- | :--- | :--- | :--- |
| `hero` | 37 / 58,340 | 37 / 58,680 | 16.7 / 18.0 | 16.7 / 18.4 |
| `workstation` | 33 / 53,636 | 33 / 53,976 | 17.0 / 30.6 | 16.65 / 25.8 |
| `active-tuning` | 26 / 39,454 | 26 / 39,794 | 16.5 / 19.8 | 16.8 / 21.1 |
| `recovered-display` | 26 / 39,454 | 26 / 39,794 | 16.25 / 23.9 | 16.7 / 18.1 |
| `planet` | 14 / 37,584 | 14 / 37,584 | 16.7 / 19.8 | 16.6 / 19.7 |
| `stair-original` | 17 / 41,112 | 17 / 41,112 | 16.7 / 17.3 | 16.7 / 17.4 |
| `stair-transformed` | 18 / 42,288 | 18 / 42,288 | 16.55 / 19.3 | 16.7 / 17.1 |
| `exit` | 17 / 36,778 | 17 / 37,118 | 16.7 / 18.5 | 16.75 / 20.0 |
| `passage` | 13 / 22,224 | 13 / 22,224 | 16.7 / 27.3 | 16.65 / 20.4 |

## Medium Tail-Latency Investigation and 5-Minute Native Intel Production Benchmarks

Per-phase inspection of [M07A.4 `medium.json`](../milestone-07a.4/performance-after/medium.json) showed 72 of its 102 `>25 ms` frames (`6 >50 ms`, and its single `68 ms` longTask at `6,825 ms`) occurred inside `Tune receiver and recover transmission`, while exterior views (`Observe original staircase`: `0 / 582` slow frames) ran without hitching. Controlled Medium re-runs on the `b99e6d0` baseline measured `0` and `2` slow frames across ~400 frames (`max 16.8 ms` / `33.4 ms`, `0` long tasks), confirming the M07A.4 Medium tuning spike was a transient startup/scheduling outlier rather than celestial shader overhead.

Full production walkthrough on native Intel HD Graphics 4400 (`960 × 600` viewport, `1.5` emulated DPR, `4× MSAA`, radio and station audio enabled, Low extended to a 5-minute / `300,000 ms` sustained walkthrough):

| Profile | Stage | Buffer | Duration / Frames | Median (ms) | p95 (ms) | p99 (ms) | Max (ms) | >25 ms / >50 ms | Long Tasks | Settled Transfer |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `low` | M07A.4 (90 s, 2 laps) | `816 × 510` | 98.2 s / 5,873 | 16.7 | 16.8 | 16.8 | 133.3 | 13 / 2 | 1 | 1,042,986 B |
| `low` | M07A.5 (5 min, 16 laps) ([low.json](performance-after/low.json)) | `816 × 510` | 311.3 s / 18,672 | 16.7 | 16.7 | 16.8 | 66.7 | 3 / 1 | 1 | 1,044,967 B |
| `medium` | M07A.4 | `960 × 600` | 42.4 s / 2,416 | 16.7 | 16.8 | 33.4 | 66.7 | 102 / 7 | 1 | 2,312,172 B |
| `medium` | M07A.5 ([medium.json](performance-after/medium.json)) | `960 × 600` | 37.9 s / 2,271 | 16.7 | 16.7 | 16.8 | 50.1 | 1 / 1 | 0 | 2,314,153 B |
| `high` | M07A.4 | `1344 × 840` | 42.0 s / 2,100 | 16.7 | 33.4 | 50.0 | 100.0 | 341 / 18 | 1 | 2,312,172 B |
| `high` | M07A.5 ([high.json](performance-after/high.json)) | `1344 × 840` | 39.5 s / 2,136 | 16.7 | 33.3 | 33.4 | 66.7 | 223 / 3 | 1 | 2,314,153 B |

Low 5-minute minute-by-minute stability ([low.json](performance-after/low.json)):
- `0–60 s`: `3,594` frames, median `16.7 ms`, p95 `16.7 ms`, p99 `16.8 ms`, `over25Ms: 2`, `over50Ms: 1` (single `81 ms` tuning startup longTask at `5,883 ms`)
- `60–120 s`: `3,600` frames, `0` slow frames (`max 16.8 ms`)
- `120–180 s`: `3,600` frames, `0` slow frames (`max 16.8 ms`)
- `180–240 s`: `3,600` frames, `1` slow frame (`max 33.2 ms`)
- `240–300 s`: `3,600` frames, `0` slow frames (`max 16.8 ms`)
- `300–311.3 s`: `678` frames, `0` slow frames (`max 16.8 ms`)

## Audio Output Levels ([audio-levels.json](performance-after/audio-levels.json))

| Signal State | Peak (Full Scale = 1) | RMS (Full Scale = 1) |
| :--- | :--- | :--- |
| `muted` | 0 | 0 |
| `radioMix` | 0.01164 | 0.00309 |
| `stationIdle` | 0.00368 | 0.00212 |
| `inspectionIdle` | 0.00217 | 0.00125 |
| `paper` | 0.01144 | 0.00183 |
| `shuffle` | 0.02135 | 0.00189 |
| `footsteps` | 0.01314 | 0.00224 |
| `postcard` | 0.03074 | 0.00407 |

## Known Limitations at World 00 Freeze

- `High` (`1.4×` DPR, `1344 × 840` at `960 × 600`, `4× MSAA`) runs near Intel HD Graphics 4400 fill-rate capacity (`223 / 2,136` frames `>25 ms`, `3` frames `>50 ms`), while `Low` and `Medium` remain solidly 60 FPS targets.
- The flooded south passage terminates cleanly at the World 00 grate parapet; outbound world transitions (`World 01: Memory Tide` onward) are deferred to Milestone 08+.

## Verification

- `npm run typecheck` (`tsc --noEmit`), `npm test` (`vitest run`: 12 test files, 59 tests passed), and `npm run build` (`vite build`: 123 modules) passed.
- `RECEIVER_BENCHMARK=1 RECEIVER_BENCHMARK_LOW_MS=300000 RECEIVER_AUDIO_REVIEW=1 RECEIVER_EVIDENCE_DIR=docs/screenshots/milestone-07a.5/performance-after PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 npm run test:e2e` passed 20 of 21 tests (1 skipped: dev-server-only pending letter preview).
