# M11.2 · The Other Lives

![Street from the south](commercial-high.png)

Run `npm run dev`, open `/?preview=anomaly` and press C. R restores the residential spawn. E inspects a window and Escape opens the preview archive. H hides captions. The scene remains development-only.

## Visual review

| View | What to check |
| --- | --- |
| [Intersection](intersection.png) · [High](commercial-high.png) · [Low](commercial-low.png) | Open crossing, lamp colours, cables, sightlines and shop silhouettes. Same commercial pose for both presets. |
| [Prototype A](prototype-a.png) · [Prototype B](prototype-b.png) | Early single-room experiment before completing the street. Compare the listener against the rear sleeves. |
| [Exterior](record-exterior.png) · [South approach](record-a.png) · [Looking back](record-b.png) | Check that the frame masks the near chair and the turntable shifts relative to the wall. |
| [Breakfast](family.png) · [Coast](ocean.png) | Daylight on opposite upper floors, seen from the other pavement. |
| [Alley](alley.png) · [Reading chair](cosmic.png) | The rear sky appears behind ordinary furniture as the player enters the lane. |
| [Wet road](road.png) · [Station](station.png) · [HUD-free view](cinematic.png) | Warm streaks below the record shop, the sealed endpoint and the main street axis. |

[Approved Gemini composition](../../../concept-art/anomaly/02-other-lives.png) places the amber listener on the left, the domestic scene farther along, and the blue horizon above a cooler shop. The route keeps those relationships, the compressed skyline, hanging wires and strong wet vanishing lines. The central road is clearer here and the diner is set back behind a smaller lantern. The family reads best from across the road. The reference has softer shadow transitions, denser irregular signs, subtler plant forms and more rain haze. Figures are deliberately simplified, with visibly geometric hair, stock and foliage. The sea is a finite procedural vista. The alley is sparse. Rear shopfronts reuse modules. Low loses reflected silhouettes and fine merchandise detail.

The paired prototype files document the first pass. The [capture script](../../../scripts/anomaly/other-lives.mjs) reproduces the final views at 1280 × 720 CSS pixels. The 1080p measurement below uses a separate browser context.

## Verification

Work started from M11.1 `780b9e3` plus the approved reference commit `ac56f6c`. The six separate owner gameplay captures were unavailable in this workspace. The comparison uses the supplied feedback, the concept and the committed residential evidence.

- TypeScript, 100 Vitest checks across 18 files and the production build passed. Tests cover the unassisted walk, kerbs, jumps against both gates, alley, glass, station and arcade, inspection bounds, blocked sightlines, versioned entries, rates, occlusion and disposal. The production JS search found no preview storage key, window diagnostic, preview subtitle or record-shop label.
- Five production Playwright checks passed in native Chrome. Coverage included movement with pointer lock, corridor strafing, resize, settings, reset, receiver and cabinet inspection, exit traversal, WebGL recovery, notices and network isolation.
- Native Chrome captured all four E interactions, reloaded and found four archive entries. Pointer capture and release, reduced-motion rain suppression, external requests and console errors or warnings were checked. All requested resources stayed local.
- [Four cycles](cycles.json) after switching High to Low each left one shared geometry and zero textures on exit. Low re-entry at the residential spawn returned to 31 geometries, 17 textures and nine programs. The script checks every audio context has closed before re-entry. This observes renderer counts, without measuring total driver memory.

## Intel walk

[Raw counters](intel.json) · [Benchmark script](../../../scripts/anomaly/market-benchmark.mjs) · [Resource design](../../ALTERNATE_REALITY_RENDERING.md)

Chrome 157.0.8103.78 on Ubuntu 26.04.1, i5-4210U and Mesa Intel HD Graphics 4400 through ANGLE OpenGL. DPR 1. Each preset starts a fresh local Vite preview. After sampling the C pose the camera faces due north and W stays down. Each lap restarts just before the shutter. Frame intervals use requestAnimationFrame. The comparison at C toggles only the window group, including glazing. Standard and High counters include the shared road mirror. Draw and triangle differences describe submissions at that pose, without estimating GPU milliseconds.

| Preset | Buffer | Seconds / laps | Mean FPS | Median / p95 / p99 ms | Total calls / triangles | Window calls / triangles |
| --- | --- | --- | --- | --- | --- | --- |
| Low | 1088 × 612 | 65.02 / 3 | 51.82 | 16.7 / 33.4 / 33.4 | 32 / 302,250 | 10 / 33,530 |
| Standard | 1280 × 720 | 25.00 / 1 | 35.11 | 33.3 / 33.4 / 33.5 | 58 / 1,064,590 | 14 / 124,950 |
| High | 1920 × 1080 | 25.01 / 1 | 17.47 | 50.1 / 83.3 / 100 | 58 / 1,064,590 | 14 / 124,950 |

Low exceeded the 30 FPS goal on this walk. [M11.1](../milestone-11.1/README.md) measured 53.22 FPS on a shorter residential path. The different geometry and sampling periods limit direct comparison. Standard and High are compatibility observations on Intel. High at 1080p has long frames. The RTX 5060 Laptop GPU is unavailable and the 60 FPS target is unverified.

During review the alley room was still being submitted through the intervening shops. Projecting the two jambs to the mouth of the alley reduced the Low window contribution from 12 calls and 36,820 triangles to 10 calls and 33,530 triangles at the C pose. Glass remains in the scene. No extra texture or offscreen pass is allocated per window.
