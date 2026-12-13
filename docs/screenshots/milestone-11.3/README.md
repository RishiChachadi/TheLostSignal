# M11.3 · The Last Station

![Amasumi platform](hero-high.png)

[Watch the climb and return](round-trip.webm) · [Approved Gemini reference](../../../concept-art/anomaly/03-last-station.png) · [Construction](../../STATION_DESIGN.md) · [Gravity](../../DIRECTIONAL_GRAVITY.md)

## Walkthrough

Run `npm run dev` and open `/?preview=anomaly`. Use T for the hall approach, then W through the central ticket lane. The player can continue straight to the sealed doorway. Use S to backtrack or turn with the mouse. Space jumps, E inspects, M enables sound, R restores the residential view and Escape opens the preview archive. Touch has a stick, drag look and on-screen controls.

| View | Review point |
| --- | --- |
| [Street entrance](entrance.png) · [Gate line](concourse.png) | Scale, fictional station name and clear central route |
| [Ordinary station](ordinary.png) · [High](hero-high.png) · [Low](hero-low.png) | Canopy construction, cold light, amber homes, stock, seating and the sweep of both tracks |
| [Railway](curve.png) · [Threshold](threshold.png) · [Mid-turn](mid.png) | Rail spacing, tactile line, lighting and local rain through the turn |
| [Vertical landing](vertical.png) · [City below](city.png) | Local horizon and view back toward ordinary roofs |
| [Optional board](board.png) · [Upper shutter](end.png) | Repeated destination and closed future route |
| [HUD-free cinematic](cinematic.png) | Composition without prompts or controls |

Stills use the real player camera at fixed review poses in a 1280 × 720 viewport. The silent WebM records actual Low canvas frames during a forward traversal followed by a backward walk, with no teleport inside the clip. It excludes the DOM and sound. Do not use recording frame times for benchmarking.

## Artistic review

The rail pair rises between two pale shelters. The clock, board and vending cabinet sit along the right-hand route, with the ordinary houses kept upright. The concept has more varied weathering and closer homes, softer spill light, denser ballast and an overhead bridge with stairs. Here the smaller station has a level entrance, protective edge rails, an open view up the line, and no bridge. Some roof, housing and bench modules repeat. Distant city blocks are a bounded backdrop. Wet highlights approximate the lamps. Japanese glyphs depend on local system fonts. The departure shutter and opposite deck are inaccessible by design. The M11.2 figures and rooms retain their existing style.

## Verification

Baseline `4c244855ae0ee11d57ad22c9e8130f92f079f43d`. Local gravity checkpoint `1cbc8b5` followed successful lab tests before the railway was built. See [the reproduction steps](../../TECHNICAL_PLAN.md#m113--station-review).

- The isolated prototype completed two browser round trips. The unit suite covered oblique controls, two input magnitudes, jump direction, low headroom, invalid pose recovery and reverse traversal from 10 to 120 Hz.
- The station run used the T entrance shortcut and live movement. It reached chart Z −211.52 at the end stop, jumped on the flat platform, bend and upper landing, inspected the east board, and walked back through the entrance. The touch pass used concurrent stick and jump contacts with reduced motion and checked R. The script positions the touch player partway up the curve to isolate that test.
- Escape closed the sound context. Renderer memory returned to one shared geometry and zero textures. The standalone route and capture scripts passed with no browser errors. The 31.5 s silent video is VP8 at 816 × 459. The automated walk checks functional continuity. Comfort and artistic approval still need owner review.

TypeScript, 113 Vitest checks across 20 files and the production build passed. Production JavaScript contained none of the station name, discovery key or street diagnostics. Five of six selected Playwright checks passed together, including the Receiver and Memory Tide routes, movement, pointer capture, resize, reset, settings, archive recovery and production isolation. Cold Storage timed out waiting for the restoration notice. Its isolated rerun passed unchanged, including the 18-step stairs, seated overlook, restoration, photography and ten transition cycles. The initial timeout remains unexplained.

## Intel measurements

[Low](intel-low.json) · [Standard](intel-standard.json) · [High](intel-high.json) · [Benchmark](../../../scripts/anomaly/station-benchmark.mjs)

Local Vite development preview, i5-4210U, Mesa Intel HD Graphics 4400, ANGLE OpenGL and Chrome 157.0.8103.78. Device DPR 1. The browser opens a fresh page at each preset. Renderer counts are a snapshot at X −0.63, chart Z −122 facing slightly west of north. Frame intervals use requestAnimationFrame while walking due north. Just before the upper shutter at Z −211.3, the run restarts at −122. No recording runs alongside these samples. Station and urban geometry are built on entry, so observed startup includes development modules, geometry and shader work.

| Preset | Drawing buffer | Seconds / passes | Mean FPS | Median / p95 / p99 ms | Calls / triangles | Geometries / textures / programs | First frame ms |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Low | 1088 × 612 | 72.02 / 2 | 59.89 | 16.7 / 16.8 / 16.8 | 52 / 242,972 | 49 / 26 / 11 | 7240 |
| Standard | 1280 × 720 | 37.00 / 1 | 53.65 | 16.7 / 33.3 / 33.4 | 53 / 327,900 | 50 / 29 / 21 | 8955 |
| High | 1920 × 1080 | 37.01 / 1 | 30.59 | 33.3 / 50 / 50.1 | 53 / 327,900 | 50 / 29 / 21 | 9139 |

Low exceeded the Intel target on this route. The station run excludes the busy commercial approach where street and station batches overlap. High and Standard are compatibility observations. The 1080p/60 target on the RTX 5060 Laptop GPU remains unmeasured. Resource counts describe the renderer at a particular pose. Peak VRAM and driver memory were not measured. Rain counts vary with the initial particle distribution.
