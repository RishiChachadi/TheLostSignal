# The Anomaly · Residential review

[Walk the local preview](../../ANOMALY_DESIGN.md) · [Owner reference](../../../concept-art/anomaly/01-residential-hero.png) · [First playable segment](first-segment.png)

[![Street at midnight, High](hero-high.png)](hero-high.png)

The picture above is the standing spawn at 1920 × 1080. All captures come directly from the WebGL canvas in Chrome. The review script positions the ordinary player at floor-level coordinates. The sky, light and rain remain live during capture. The development preview has no HUD. No grading or compositing was applied after capture.

| View | Review focus |
| --- | --- |
| [Reverse](reverse.png) · [Cinematic photograph](cinematic.png) | Rear limit, sightlines, cable depth and warm/cool balance |
| [Asphalt](road.png) | Puddle edges, normal variation, road paint and manhole |
| [Entrance](entrance.png) · [Bicycle](bicycle.png) · [Vending machine](vending.png) | Threshold, umbrellas, stand, wheel contact, planting and vending controls |
| [Utility pole](utilities.png) · [Facade](facade.png) · [Stair](stair.png) | Cables, transformer, window guards, air conditioner supports and private stair |
| [Side lane](alley.png) · [Shops](junction.png) | Both types of development boundary |
| [Low](low.png) · [Standard](standard.png) · [High](high.png) | Matched 1440 × 810 viewport. Low scales its drawing buffer. |

## Structural gate

The original worktree contained the four untracked owner references. No hotfix followed 9006ce5 on any local branch. [465cb1a](../../../tests/cold-storage.test.ts) repaired the stair posts, west dogleg, missing north guard, tread support and terrain clearance separately. Eight targeted Cold Storage checks passed. No precise owner terrain defect coordinates were included, so coverage is based on floor extents and adjoining mesh cells.

For the residential block, checked the 50 m route in both directions, crossing each kerb into a gated side lane, jumps against the lots, poles, bicycles, planting and vending machine, and finite indexed geometry on all presets. The first floor comparison exposed a floating-point seam. The raised margin now overlaps the asphalt by 1 mm. The close-view review covers frames, sills, guards, canopies, drains, equipment brackets, wire attachments and the closed exterior stair. The upper apartment stair is private scenery. The far chain and shutter match the walk limits.

## Lifecycle

[Four Low unload and re-entry cycles](cycles.json) follow High → Standard → Low switches on a single canvas. Active Low consistently returned to 19 geometries and 14 textures. Each exit returned to one geometry and no textures. Three.js keeps one module-level sprite quad. No increasing allocation count appeared over these cycles. This check does not establish a full driver-memory or long-duration heap profile. Each gesture-created audio context closed. The script also checks pointer capture, mouse look, release, walking, jump input, reset, reduced-motion rain removal, browser errors and persistent keys.

## Native Intel walkthrough

[Raw frame and loading measurements](intel.json) · [Capture script](../../../scripts/anomaly/review.mjs) · [Benchmark](../../../scripts/anomaly/benchmark.mjs)

Ubuntu 26.04.1, i5-4210U, schedutil governor, Chrome 157.0.8103.78, ANGLE OpenGL on Mesa Intel HD Graphics 4400. Device DPR 1. Each fresh context uses the local Vite development preview. Times start at navigation. The first observed frame includes development module loading, scene generation and shader startup. Map response times measure transfer completion, separate from decode. The forward walk lasts 20 seconds and ends at the chain. Frame times come from requestAnimationFrame. Draw counts are renderer snapshots including reflected geometry where active. Intel High is a compatibility observation. RTX 5060 Laptop GPU timing remains open.

| Preset | Buffer | Mean FPS | Median / p95 / p99 ms | Calls / triangles | First frame observed | WebP body bytes |
| --- | --- | ---: | --- | --- | ---: | ---: |
| Low | 1088 × 612 | 53.22 | 16.7 / 33.3 / 33.4 | 34 / 187,382 | 5.850 s | 443,006 |
| Standard | 1280 × 720 | 36.05 | 33.3 / 33.4 / 33.5 | 66 / 663,232 | 2.288 s | 1,868,736 |
| High | 1920 × 1080 | 18.89 | 50.0 / 66.7 / 83.4 | 66 / 663,232 | 2.972 s | 1,868,736 |

Low ran first against a newly started server. Startup figures include Vite transforms and cannot rank the presets by load speed. Low exceeded the 30 FPS average target in this sample. The short run does not establish sustained thermal performance. A first exploratory run missed image timings and was interrupted by hot reload. The recorded repeat enlarged the resource timing buffer and asserted arrival at the crossing.

## Verification

TypeScript and the production build passed. Vitest passed 94 checks across 17 files. Repeated the four residential checks and typecheck after the final stair and sky changes. The final preview capture script passed with no browser errors or warnings. The production output excludes street assets, Japanese sign text and review hooks.

Seven selected production Playwright checks passed across two runs. The initial process stopped after four passes. The remaining three passed after closing the leftover loopback server. Coverage includes the Receiver corridor, settings, pointer lock, resize, reset, inspection route, WebGL recovery, HTML archive, notices, Receiver and Memory Tide threshold crossings, and the Cold Storage restoration, stairs, overlook, photography and ten transition cycles. No Omen measurement or deployment was performed.

The most visible remaining differences from the reference are the sharp shadow edges, simplified stock and foliage, repeating architectural details, and the shorter vista. The original references are local owner files outside the milestone commit.
