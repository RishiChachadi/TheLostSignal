# M11.4 · Beyond the Coordinates

![The crossing from the upper railway](hero-high.png)

[Watch the connected walk with sound](crossing.webm) · [Approved Gemini concept](../../../concept-art/anomaly/04-dimensional-crossing.png) · [Route and score](../../DIMENSIONAL_CROSSING_DESIGN.md) · [Reproduction](../../TECHNICAL_PLAN.md#m114--crossing-review)

## Owner walkthrough

Run `npm run dev`, open `/?preview=anomaly` and press X for the last five metres of the station. Press M for sound. Follow the gold strip with W. Both turns are reversible with S. Allow around two minutes plus stops. The right and left bays take you closer to the windows. E is optional. The final dial is sealed. R resets to the residential view. C and T still lead to the shops and station. The isolated lab and ordinary game remain separate.

| View | What to look for |
| --- | --- |
| [Departure](opening.png) · [Separation](reveal.png) | The old upper gate opens onto the next shelter in the same frame |
| [Low](hero-low.png) · [High](hero-high.png) · [First checkpoint](first-pass.png) | Track gap, wet concrete, benches, cables and warm domestic light |
| [Suspended roofs](suspended.png) · [HUD-free view](cinematic.png) | Truss walks, balconies and a second street overhead |
| [First turn](first.png) · [New vertical](alternate.png) · [Window banks](lights.png) | The path remains level in the local frame as the city rotates |
| [Listener](listener.png) · [Family](family.png) · [Ocean](ocean.png) · [Reading chair](reading.png) | Four optional interiors in order along the route |
| [Second turn](second.png) · [Observation deck](overlook.png) · [Threshold](threshold.png) | The lattice falls away and the last lamp faces an empty sky |

The 16 final stills use scripted player poses at 1280 × 720. The first checkpoint image is retained separately for comparison. The uncut 45.3 s Low recording follows live keyboard movement from X through the first turn, including three jumps. Chrome recorded the 816 × 459 canvas and the game's master audio bus as VP8 and 48 kHz Opus. The sky, motion and sound are generated in real time. The capture omits the DOM. The route checks continue beyond the end of the clip.

## Intel measurements

[Low](intel-low.json) · [Standard](intel-standard.json) · [High](intel-high.json)

Local development preview on the i5-4210U with Mesa Intel HD Graphics 4400, ANGLE OpenGL and Chrome 157.0.8103.78 at device DPR 1. Fresh browser pages, sound off and no recording. Hero counters use X −0.96 and chart Z −222. Timed walks use X 0 and face north.

| Preset | Buffer | Seconds | Mean FPS | Median / p95 / p99 ms | Calls / triangles | Geometries / textures / programs | First observed frame ms |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Low | 1088 × 612 | 116.02 | 59.22 | 16.7 / 16.8 / 33.3 | 26 / 335,290 | 40 / 17 / 13 | 7,771 |
| Standard | 1280 × 720 | 41.02 | 45.20 | 16.7 / 33.4 / 50.0 | 38 / 542,658 | 46 / 20 / 20 | 13,984 |
| High | 1920 × 1080 | 41.02 | 25.77 | 33.4 / 66.7 / 83.4 | 38 / 545,490 | 46 / 20 / 20 | 11,604 |

The retained Low report spans 6,871 frames from −207 to −502.03. The script saved it after the endpoint and console assertions. All runtime sources and the benchmark predate that report and stayed unchanged during verification. Low exceeded the 30 FPS target. The five Low markers show 12–26 calls, 46–59 resident geometries and 17 textures as interiors appear. Standard and High sample −222 through approximately −328. These numbers describe browser frame intervals, including CPU work. Development startup includes module loading. There is no peak VRAM measurement. RTX 5060 Laptop validation remains deferred.

## Artistic comparison

The reference sets a low horizon between an overhanging right shelter and a smaller platform across a broken track bed. The player view preserves that relationship. Warm windows remain visible above and below the rails after the familiar station roof ends. The listener and breakfast table give the distant lights a human scale. The quietest view is the last terrace, where the empty sky takes the place of the apartment banks.

The reference has softer amber haze, more weathered surfaces and a larger gap in the track foreground. In play, a continuous strip and brighter guard posts define the safe side. The shelter fills more of the view, the opening onto the sky is narrower, and repeated gables and identical distant window patterns are visible. Bridges and stair flights are detached scenery. The final dial is static. Wet reflections approximate nearby lights. The extra turns and final pacing await owner comfort and artistic review.

## Verification

The synchronized M11.3 starting point was 44caecd. The 1cbc8b5 lab prototype and 7f34088 route checkpoint remain in history. The lab still uses a single bend. There are no changes to the ordinary controller, world registry or production thresholds.

- The 15 Hz residential walk reaches the final barrier. At 10 and 60 Hz, tests walk and jump through both turns in both directions. Checks cover surface normals, camera continuity, diagonal edge contact, safe pose recovery, door geometry, furniture, rail returns and all four inspection rays.
- Low and detailed deck batches match the chart at 299,037 and 315,105 mapped vertices respectively. The checks also cover finite buffers and valid indices.
- The desktop recording uses live input from the station landing. After recording, S took the player back through the first turn. The next check starts just before turn two, jumps on and beyond the curve, then stops and returns. The browser observed a steady oscillator creation count during the settled pause and fresh notes on the return.
- M closed the active context after the recorded walk. Escape closed every active graph across three Low cycles. The first cycle visited the shops and had 68 geometries and 27 textures at inspection. Two subsequent direct entries both showed 49 geometries and 17 textures. Each exit returned to one shared geometry and zero textures. Three.js retains three scratch/copy framebuffers on the persistent canvas. Standard added one street mirror and released it on exit. No crossing render target appeared. The optional Side B entry survived a page reload.
- The touch pass used Chrome emulation with reduced motion. It selected X, positioned the visitor within turn one, moved and jumped with two contacts, checked the peripheral mask and landing, then reset with R.
- TypeScript, 122 Vitest checks across 21 files and the Vite production build passed. No street diagnostics, preview archive key, crossing shortcut text or last-departure identifier appeared in production JavaScript.

The first combined desktop process stopped after the second-turn return. Cleanup ran separately. Two initial test assumptions were corrected during verification. The third chord continues across the start of the last fade, and the renderer retains three internal framebuffers while the canvas exists. No gameplay change was needed for either check.

All five selected native Chrome production-preview regressions passed. They covered pointer lock and release, settings, resize, pause, reset, corridor movement, the Receiver walk, short-range inspections, archive recovery after WebGL loss, notices, private content and external requests. The capture script reported no console warnings, errors or outside requests. Memory Tide and Cold Storage had unit coverage in this pass. Their full browser journeys were outside this targeted run because the runtime changes are confined to the development-only Anomaly.
