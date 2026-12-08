# Milestone 08 Verification, Screenshots, and Repeated-Transition Measurements

Evidence gathered on native Intel Mesa OpenGL ES 3.2 (`ANGLE (Intel, Mesa Intel(R) HD Graphics 4400 (HSW GT2), OpenGL ES 3.2)`).

## Implemented Capabilities Verified

- **World Registry & Lifecycle (`registry.ts`, `types.ts`, `WorldCanvas.tsx`, `useGame.ts`)**: Code-split lazy modules (`world-*.js`: `66.62 kB` Receiver, `6.57 kB` Memory Tide), monotonic transition token cancellation, failed-load Retry / Return to safe world recovery, and single active heavy scene per WebGL2 `<Canvas>`.
- **Jumping & 3D Collision (`player.ts`, `collision.ts`, `input.ts`)**: Substepped Velocity Verlet integration (`9.81 m/s²`, `3.2 m/s` jump, `~0.52 m` unobstructed apex), `0.24 m` stair step-up (`0.18 m` Memory Tide steps), sheer ledge jump gating (`0.40 m` / `0.42 m` terraces), `ceilingClearanceY` clamping (`2.08 m` west colonnade beam), hardened Receiver barriers, `dt <= 0.12 s` clamping, and out-of-bounds/NaN restoration.
- **Persistence & M07A.5 Compatibility (`progress.ts`)**: Seamlessly migrates existing transmission, anomaly, and artifact keys while persisting `currentWorldId`, `currentSpawnId`, `unlockedWorlds`, `worldDiscoveries`, and `returnSpawns` under `lost-signal:world-progress:v1`, with multi-world reset returning to World 00 `entry`.

## Visual Evidence

| View | Capture | Notes |
| :--- | :--- | :--- |
| Receiver entrance (`Low`) | [receiver-hero.png](receiver-hero.png) | Preserved World 00 arrival corridor (`X -7.35, Z 3.47, Y 1.70`) & updated control hints (plus frozen hero frame verified in [M07A.5 hero](../milestone-07a.5/after/hero.png)) |
| Passage threshold | [receiver-passage.png](receiver-passage.png) | Flooded south sill offering `E Enter Memory Tide` once unsealed |
| World transition | [transition.png](transition.png) | Restrained atmospheric fade scrim (`Memory Tide`) clearing movement input |
| Memory Tide courtyard | [memory-tide.png](memory-tide.png) | Indian stepwell sandstone blockout, shallow reflective water basin, twilight gradient (`5` draw calls, `1,378` tris) |
| Elevation & jumping | [memory-tide-jump.png](memory-tide-jump.png) | Player landed atop `0.42 m` east stepwell terrace (`Y 2.12`) after jumping across basin margin |
| Return portal | [return-portal.png](return-portal.png) | North return aperture inside Memory Tide offering `E Return to The Receiver` |
| Receiver after return | [receiver-returned.png](receiver-returned.png) | Coherent arrival at `passage-return` (`X 3.25, Z 8.60, Y 1.70`) facing open bulkhead & transformed stair |
| Mobile jump controls | [mobile-jump.png](mobile-jump.png) | Touch HUD (`MoveStick`, `Jump`, `Inspect`, `Photo`, `Pause`) |

## 10-Cycle Repeated Transition Stability ([transition-cycles.json](transition-cycles.json))

Ten consecutive Receiver → Memory Tide → Receiver round trips (20 transitions total) with station audio enabled:

- **AudioContext Lifecycle**: `created: 21`, `closed: 20` (`1` active graph at rest; zero duplicate or leaked contexts).
- **WebGL2 Memory Counts (`gl.info.memory`)**:
  - **Memory Tide**: `geometries: 5`, `textures: 3` on every cycle `1..10`.
  - **Receiver**: `geometries: 40`, `textures: 13` on every cycle `1..10`.
- **Transition Latency**:
  - Receiver → Memory Tide: `429–481 ms` (includes `240 ms` fade settle).
  - Memory Tide → Receiver: `1,624–1,815 ms` (includes procedural sky/planet synthesis & GLB parse).
- **JS Heap (`performance.memory.usedJSHeapSize`, non-GPU telemetry)**: Stabilized at `~33.1–36.0 MB` across settled cycles `5–10` (`30.9–34.4 MB` on cycle 1).

## Native Intel Production Receiver Benchmark (`960 × 600`, 1.5 Emulated DPR, 4× MSAA)

| Profile | Milestone | Buffer | Frames | Median (ms) | p95 (ms) | p99 (ms) | Max (ms) | >25 ms / >50 ms | Long Tasks | Settled Transfer |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `low` (90 s) | M07A.4 | `816 × 510` | 5,873 | 16.7 | 16.8 | 16.8 | 133.3 | 13 / 2 | 1 | 1,042,986 B |
| `low` (90 s) | M08 ([low.json](performance-after/low.json)) | `816 × 510` | 5,992 | 16.7 | 16.7 | 16.8 | 83.3 | 4 / 2 | 1 | 1,051,856 B |
| `medium` | M07A.5 | `960 × 600` | 2,271 | 16.7 | 16.7 | 16.8 | 50.1 | 1 / 1 | 0 | 2,314,153 B |
| `medium` | M08 ([medium.json](performance-after/medium.json)) | `960 × 600` | 2,258 | 16.7 | 16.8 | 16.8 | 33.5 | 3 / 0 | 0 | 2,321,042 B |
| `high` | M07A.5 | `1344 × 840` | 2,136 | 16.7 | 33.3 | 33.4 | 66.7 | 223 / 3 | 1 | 2,314,153 B |
| `high` | M08 ([high.json](performance-after/high.json)) | `1344 × 840` | 2,109 | 16.7 | 33.3 | 33.4 | 83.4 | 241 / 3 | 1 | 2,321,042 B |

## Audio Output Levels ([audio-levels.json](performance-after/audio-levels.json))

| Signal State | Peak (Full Scale = 1) | RMS (Full Scale = 1) |
| :--- | :--- | :--- |
| `muted` | 0 | 0 |
| `radioMix` | 0.01106 | 0.00319 |
| `stationIdle` | 0.00368 | 0.00212 |
| `inspectionIdle` | 0.00218 | 0.00125 |
| `paper` | 0.01242 | 0.00189 |
| `shuffle` | 0.02113 | 0.00189 |
| `footsteps` | 0.01121 | 0.00217 |
| `postcard` | 0.03413 | 0.00422 |

## Known Limitations at M08

- **Directional gravity (M11)**: `MovementConfig.gravity` exposes configurable magnitude and normalized direction, while arbitrary tilted surface-normal collision and rotated camera up-vectors remain deferred to M11 (*The Anomaly*) as documented in [Movement system](../../MOVEMENT_SYSTEM.md).
- **Memory Tide artistic finish (M09)**: World 01 uses a minimal sandstone/water geometric traversal blockout using shared local WebP surface maps; final narrative fragments, custom soundtrack stems, and rich architectural dressing belong to M09.
- **High profile fill rate**: Receiver `High` (`1344 × 840` at `4× MSAA`) continues to run near Intel HD Graphics 4400 fill-rate capacity (`p95: 33.3 ms`), while `Low` and `Medium` maintain locked `16.7–16.8 ms` p95 pacing.

## Verification Summary

- `npm run typecheck` (`tsc --noEmit`): 0 errors.
- `npm test` (`vitest run`): 14 test files, 76 tests passed.
- `npm run build` (`vite build`): 131 modules built cleanly with split lazy chunks (`world-*.js` `66.62 kB` Receiver, `6.57 kB` Memory Tide).
- `RECEIVER_BENCHMARK=1 RECEIVER_BENCHMARK_LOW_MS=90000 MULTI_WORLD_CYCLES=1 RECEIVER_AUDIO_REVIEW=1 RECEIVER_EVIDENCE_DIR=docs/screenshots/milestone-08/performance-after PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 npm run test:e2e`: 24 passed, 1 skipped (dev-server-only pending letter preview).
