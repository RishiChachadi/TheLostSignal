# Milestone 07A.4 Matched Views and Target-Hardware Data

Matched before-and-after captures compare commit `cfa3c01` (Milestone 07A.3 baseline, `before/`) against the Milestone 07A.4 celestial and atmospheric rendering pipeline (`after/`) on native Intel Mesa OpenGL ES 3.2 (`ANGLE (Intel, Mesa Intel(R) HD Graphics 4400 (HSW GT2), OpenGL ES 3.2)`).

## Visual and Technical Summary

- **Planetary rendering (`GasGiant.tsx`)**: Upgraded from `256 × 128` sinusoidal bands to a seamless `1024 × 512` turbulent zonal atmosphere texture with storm eddies, nested coplanar with the ring plane under `RING_TILT`, lit via Minnaert limb darkening, a warm Rayleigh twilight terminator, subtle ring-shine on the night limb, and a `1.042 × R` outer exosphere scatter shell whose opacity tapers cleanly to zero at its outer silhouette (`72 × 48` planet mesh).
- **Planetary rings**: Upgraded from a `160 × 1` sRGB strip to a `512 × 2` linear mipmapped profile encoding the C-ring inner veil, B-ring ringlets, sharp Cassini Division, A-ring with Encke gap, and F-ring (`128` radial segments). Added exact planet-on-ring umbra/penumbra (preserving full ring optical depth to occlude stars cleanly behind darkened rings) and exact ring-on-planet Cassini/band shadows.
- **Cosmic sky & starfield (`CosmicSkyDome.tsx`, `Starfield.tsx`)**: Deepened the void backdrop (`#03070f` zenith to `#193240` canyon glow) with galactic-plane projected, rotated octaves from a `512 × 256` RGBA periodic dust map (teal, muted violet, warm-gold core dust, dark rifts) and `2,400` spectral pinpoint stars in a single additive draw call.
- **Architectural atmosphere & subtle motion**: Lowered `fogExp2` density from `0.018` (`#395867`) to `0.0112` (`#243d4d`), added `'distant'` elevation lightwell baking in `bakedLighting.ts`, refined three `CanyonHaze` chasm shafts, and added slow deterministic cloud/dust/haze drift gated by `prefers-reduced-motion: reduce` (staircase transformation remains un-animated).
- **High-quality active-tuning optimization**: Targeted profiling showed High (`1344 × 840` at `1.4× DPR` + `4× MSAA`) runs close to the `16.67 ms` vsync boundary (~2× pixel count of Medium), while `ActiveScope`'s 20 Hz `ctx.shadowBlur = 9` canvas draws and full-scene React re-renders pushed tail frames to `50–83.3 ms`. Replacing `shadowBlur` with a dual-pass stroke and isolating static room/exterior batches inside `memo(StationArchitecture)` reduced High `>50 ms` frames from `68` to `18` overall (`62` to `17` during active tuning).

## Matched Views (`1200 × 750`, `1020 × 637` Low Buffer, 4× MSAA)

| View | Before (`cfa3c01`) | After (`M07A.4`) | Focus |
| :--- | :--- | :--- | :--- |
| Opening hero (`Low`) | [before/hero.png](before/hero.png) | [after/hero.png](after/hero.png) | Warm workstation framing monumental architecture, ringed planet, and stair |
| Opening hero (`Medium`) | [before/hero-medium.png](before/hero-medium.png) | [after/hero-medium.png](after/hero-medium.png) | Full PBR surfaces, canyon haze, and celestial aperture at 1.0 DPR |
| Opening hero (`High`) | [before/hero-high.png](before/hero-high.png) | [after/hero-high.png](after/hero-high.png) | Full PBR + practical shadows and celestial backdrop at 1.4 DPR |
| Workstation & exterior | [before/workstation-exterior.png](before/workstation-exterior.png) | [after/workstation-exterior.png](after/workstation-exterior.png) | Desk lamp, receiver, headphones, and exterior cosmic composition |
| Planet close-up (`Low`) | [before/planet.png](before/planet.png) | [after/planet.png](after/planet.png) | Coplanar cloud belts, dusk terminator, Cassini ring shadow, and sky dust |
| Planet close-up (`Medium`) | [before/planet-medium.png](before/planet-medium.png) | [after/planet-medium.png](after/planet-medium.png) | Planet and background nebula at Medium quality (`1200 × 750`) |
| Planet close-up (`High`) | [before/planet-high.png](before/planet-high.png) | [after/planet-high.png](after/planet-high.png) | Planet and atmospheric limb scatter at High quality (`1680 × 1050`) |
| Rings & occlusion | [before/rings.png](before/rings.png) | [after/rings.png](after/rings.png) | Ring divisions, front/back planet occlusion, and planetary shadow |
| Distant structures | [before/distant-structures.png](before/distant-structures.png) | [after/distant-structures.png](after/distant-structures.png) | Progressive depth separation across piers, suspended frames, and towers |
| Original staircase | [before/stair-original.png](before/stair-original.png) | [after/stair-original.png](after/stair-original.png) | Preserved vertical helix against atmospheric depth and chasm mist |
| Transformed staircase | [before/stair-transformed.png](before/stair-transformed.png) | [after/stair-transformed.png](after/stair-transformed.png) | Preserved M05 horizontal anomaly pose and depth readability |
| Observation parapet | [before/parapet.png](before/parapet.png) | [after/parapet.png](after/parapet.png) | North bay cosmic gaze with diagonal galactic dust and spectral stars |
| East platform vista | [before/east-vista.png](before/east-vista.png) | [after/east-vista.png](after/east-vista.png) | Secondary northeast perspective framing pier, cable, and planet edge |

## Native Intel View Counters (`1200 × 750`, Emulated 1.5 DPR)

| View (Profile) | Before Calls / Tris | After Calls / Tris | Before Median / p95 (ms) | After Median / p95 (ms) |
| :--- | :--- | :--- | :--- | :--- |
| `hero` (`Low`, `1020 × 637`) | 37 / 51,636 | 37 / 58,340 | 16.7 / 17.6 | 16.7 / 17.3 |
| `workstation-exterior` (`Low`) | 37 / 51,636 | 37 / 58,340 | 16.8 / 26.4 | 16.7 / 18.3 |
| `planet` (`Low`) | 14 / 30,880 | 14 / 37,584 | 16.7 / 18.9 | 16.7 / 17.3 |
| `rings` (`Low`) | 14 / 30,880 | 14 / 37,584 | 16.8 / 22.9 | 16.7 / 17.1 |
| `distant-structures` (`Low`) | 16 / 33,232 | 16 / 39,936 | 16.7 / 18.4 | 16.65 / 19.8 |
| `stair-original` (`Low`) | 17 / 34,408 | 17 / 41,112 | 16.7 / 17.7 | 16.7 / 17.5 |
| `stair-transformed` (`Low`) | 18 / 35,584 | 18 / 42,288 | 16.6 / 18.1 | 16.7 / 19.3 |
| `parapet` (`Low`) | 16 / 33,232 | 16 / 39,936 | 16.7 / 18.0 | 16.7 / 18.8 |
| `east-vista` (`Low`) | 13 / 22,728 | 13 / 29,432 | 16.7 / 17.4 | 16.7 / 17.4 |
| `hero` (`Medium`, `1200 × 750`) | 39 / 51,640 | 40 / 58,346 | 16.65 / 23.1 | 16.7 / 23.2 |
| `planet` (`Medium`, `1200 × 750`) | 16 / 30,884 | 17 / 37,590 | 16.7 / 17.5 | 16.75 / 21.7 |
| `hero` (`High`, `1680 × 1050`) | 39 / 51,654 | 40 / 58,360 | 26.1 / 35.1 | 25.25 / 28.4 |
| `planet` (`High`, `1680 × 1050`) | 16 / 30,898 | 17 / 37,604 | 15.75 / 27.4 | 17.05 / 21.1 |

## Native Intel Production Benchmark (`960 × 600` Viewport, 1.5 Emulated DPR, 4× MSAA)

| Profile | Stage | Buffer | Frames | Median (ms) | p95 (ms) | p99 (ms) | Max (ms) | >25 ms / >50 ms | Long Tasks | Settled Transfer |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `low` (90 s) | M07A.3 ([low.json](../milestone-07a.3/performance-after/low.json)) | `816 × 510` | 5,934 | 16.7 | 16.8 | 16.8 | 116.7 | 5 / 2 | 2 | 1,039,682 B |
| `low` (90 s) | M07A.4 ([low.json](performance-after/low.json)) | `816 × 510` | 5,873 | 16.7 | 16.8 | 16.8 | 133.3 | 13 / 2 | 1 | 1,042,986 B |
| `medium` | M07A.3 ([medium.json](../milestone-07a.3/performance-after/medium.json)) | `960 × 600` | 2,316 | 16.7 | 16.8 | 33.3 | 49.9 | 37 / 0 | 0 | 2,308,868 B |
| `medium` | M07A.4 ([medium.json](performance-after/medium.json)) | `960 × 600` | 2,416 | 16.7 | 16.8 | 33.4 | 66.7 | 102 / 7 | 1 | 2,312,172 B |
| `high` | M07A.3 ([high.json](../milestone-07a.3/performance-after/high.json)) | `1344 × 840` | 2,126 | 16.7 | 50.0 | 83.3 | 116.7 | 548 / 68 | 5 | 2,308,868 B |
| `high` | M07A.4 ([high.json](performance-after/high.json)) | `1344 × 840` | 2,100 | 16.7 | 33.4 | 50.0 | 100.0 | 341 / 18 | 1 | 2,312,172 B |

Active-tuning phase comparison on `High`: M07A.3 recorded median `33.4 ms`, p95 `83.3 ms`, `over25Ms: 266 / 326`, `over50Ms: 62`; M07A.4 recorded median `33.3 ms`, p95 `50.1 ms`, `over25Ms: 226 / 327`, `over50Ms: 17`.

## Audio Output Levels ([audio-levels.json](performance-after/audio-levels.json))

| Signal State | Peak (Full Scale = 1) | RMS (Full Scale = 1) |
| :--- | :--- | :--- |
| `muted` | 0 | 0 |
| `radioMix` | 0.0120 | 0.00306 |
| `stationIdle` | 0.00368 | 0.00203 |
| `inspectionIdle` | 0.00217 | 0.00125 |
| `paper` | 0.0123 | 0.00182 |
| `shuffle` | 0.0182 | 0.00197 |
| `footsteps` | 0.0135 | 0.00228 |
| `postcard` | 0.0274 | 0.00403 |

## Verification

- `npm run typecheck` (`tsc --noEmit`), `npm test` (`vitest run`: 11 test files, 55 tests passed), and `npm run build` (`vite build`: 122 modules) passed.
- `RECEIVER_BENCHMARK=1 RECEIVER_BENCHMARK_LOW_MS=90000 RECEIVER_AUDIO_REVIEW=1 RECEIVER_EVIDENCE_DIR=docs/screenshots/milestone-07a.4/performance-after PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 npm run test:e2e` passed 19 of 20 tests (1 skipped: dev-server-only pending letter preview).
