# M11.5 · The Anomaly

![Crossing toward the warm horizon](crossing-high.png)

[Production journey and saves](../../ANOMALY_INTEGRATION.md) · [Approved concepts](../../../concept-art/anomaly) · [Windows playtest procedure](../../OMEN_PLAYTEST.md)

## Player views

| Sequence | Images |
| --- | --- |
| Cold Storage tunnel | [Departure](cold-departure.png) · [Arrival](production-arrival.png) · [Returning](return-passage.png) |
| Residential | [Low](residential-low.png) · [Standard](residential-standard.png) · [High](residential-high.png) · [Reverse](residential-reverse.png) · [Timber door and planting](residential-detail.png) |
| Commercial | [Street](commercial.png) · [Record shop facade](record-exterior.png) · [Wet road](road.png) |
| Alternate realities | [Family](family.png) · [Listener, north jamb](record-a.png) · [Listener, south jamb](record-b.png) · [Ocean](ocean.png) · [Reading chair](cosmic.png) |
| Amasumi station | [Entrance](station-entrance.png) · [Ordinary platform](station-platform.png) · [Vending case](station-detail.png) · [Curved line](station-curve.png) · [Return from the upper platform](station-return.png) |
| Dimensional crossing | [Separation](separation.png) · [Low](crossing-low.png) · [Standard](crossing-standard.png) · [High](crossing-high.png) · [Suspended homes](suspended.png) · [Lattice](lattice.png) · [First turn](first-turn.png) · [Opening](opening.png) · [Terrace](terrace.png) · [Sealed dial](threshold.png) |
| Production endpoint | [Reached from the Receiver on a fresh save](production-threshold.png) |

The street and crossing comparisons use the same 1280 × 720 viewport and player pose for each preset. The gallery uses the game camera. Production tunnel and endpoint images use the ordinary route with the HUD hidden. The before captures come from commit 89de25b at the matching preset and pose.

| View | M11.4 | M11.5 |
| --- | --- | --- |
| Residential approach | [Before](before/residential-high.png) | [After](residential-high.png) |
| Record listener | [Before](before/record-a.png) | [After](record-a.png) |
| Ocean aperture | [Before](before/ocean.png) | [After](ocean.png) |
| Crossing horizon | [Before](before/crossing-high.png) | [After](crossing-high.png) |

Compared with the concept, the right-hand railway roof and broken track bed still anchor the reveal. The corridor now has more negative space above the skyline and a stronger warm horizon. Gable profiles and apartment blocks repeat visibly. Residential and commercial surfaces retain their sharp geometric edges. The figures remain stylized, particularly at grazing angles. The ocean is a procedural direction field viewed through a modeled recess. In the final passage, a brief veil covers the scene exchange. Owner review is still needed for the gravity turns, window scenes and chapter pacing.

## Measured graphics performance

Native Chrome 157.0.8103.78, ANGLE OpenGL on Intel HD Graphics 4400, with device DPR 1. Fresh Vite development page per preset. The benchmark samples requestAnimationFrame intervals with audio muted. No gallery or video capture ran concurrently with these measurements. The first frame observation includes development startup and gives a bound on readiness.

| Preset | Drawing buffer | Run time | FPS | Median / p95 / p99 ms | First observed frame |
| --- | --- | --- | --- | --- | --- |
| [Low](intel-low.json) | 1088 × 612 | 305.03 s | 56.19 | 16.7 / 33.3 / 33.4 | 6.47 s |
| [Standard](intel-standard.json) | 1280 × 720 | 88.48 s | 38.12 | 33.2 / 49.9 / 50.1 | 6.92 s |
| [High](intel-high.json) | 1920 × 1080 | 88.66 s | 20.94 | 49.9 / 66.8 / 83.4 | 7.22 s |

Low walks continuously from the residential spawn through all districts, with stops at the record listener, crossing reveal, east overlook and final terrace. The shorter Standard and High runs follow the urban and station route, then use the development shortcut to sample the crossing up to the first bend. At the reported markers, Low submits 12–47 calls and 242,192–562,228 triangles, with 26–71 geometries, 16–27 textures and three renderer framebuffers. Standard and High submit 14–93 calls and 327,126–1,128,486 triangles, with 26–69 geometries, 19–30 textures and four framebuffers. The extra buffer is the existing street mirror. Room groups use the main pass. These routes include more of the urban and station workload than M11.4. High is an Intel compatibility observation. RTX 5060 Laptop GPU testing and peak VRAM are outstanding.

## Transition and lifecycle

Ten two-way production visits included a reload, keyboard inspection fallback and nine timed warm cycles. Warm cycles measured about 4.96–5.34 s from starting the walk toward the east threshold to the Anomaly diagnostic, and 3.17–3.70 s to return. The measurements include a few metres of travel and diagnostic latency. After settling at the low-detail arrivals, each visit reported 26 geometries, 17 textures and three framebuffers in The Anomaly, and 25 geometries, eight textures and three framebuffers in Cold Storage. Each had one open audio context with sound enabled. Listener counts were outside this audit. [Raw samples](transition-cycles.json)

The private recordings are in the workspace under `playtest.local/M11.5/`, which Git ignores. The 3 min 30 s production chapter follows real player movement from the urban arrival to the dial and includes the live audio mix. The 22 s tunnel clip captures both sides on the game canvas without audio or the DOM veil. The 45 s crossing clip records the station departure and first bend with the adaptive score. Captures were separate from benchmarking.

## Journey and verification

The fresh-save run tuned the Receiver, discovered the staircase, launched the boat, found the gathering bench, restored the reel and sat at the alpine overlook before walking into The Anomaly. It reached the sealed dial after 6 min 9 s, with 3 min 30 s inside The Anomaly. The run used scripted keyboard and drag input. That timing excludes ordinary player exploration and establishes a lower bound for the four-world route. The 22–30 minute design target applies to the eventual game. [Route timing](production-route.json)

TypeScript, 122 Vitest checks and the production build passed. The test suite covers support slabs, guards, both outward turns in both directions at low and normal tick rates, mapped rail surfaces, and window and frame visibility. Browser checks covered a fresh forward journey, the old-save route, optional discoveries, rotated photography and arrival recovery, production transitions and asset loading. Preview checks covered reversing the first and second turns, music when still and backtracking, cleanup and reduced-motion touch. Production JavaScript was checked for preview controls, keys, diagnostics and lab markers.

The first fresh run approached Cold Storage's departure too close to its lower guard. The route was corrected to aim through the tunnel centre. A later run used a locator scoped to the Archive summary even though both discovery headings were present. The test now checks the headings. The centred approach also keeps the browser walker clear of the side posts on the upper railway gate. A production build running during an unrelated cold regression caused stale asset requests to return 404. The isolated run against the fixed build passed. The earlier preview cleanup run needed a readiness wait for the audio context. Frame-time measurements preceded the final small ocean layer placement and horizon tuning.

The production Playwright checks passed in split runs for 22 existing regressions and three Anomaly scenarios. The fresh run reached the dial, photographed it, verified both Archive headings, reloaded at the safe arrival and returned to Memory Tide. A follow-up began at that Anomaly arrival and verified the full reverse route to the Receiver. The central pavilion path avoided the eastern forecourt blockers encountered in the first return attempt. The old-save chapter scenario passed with both records preserved after an airborne reload. The separate ten-cycle scenario exercised the walking and inspect modes of the connection and bounded resource usage.

The default suite skips the opt-in Receiver–Memory Tide stability benchmark and the private development letter test. The older rendering benchmarks and optional audio export spec were outside this run. The M11.5 chapter benchmarks and private recordings cover the new world. Windows launcher execution and Omen measurements require a Windows test machine.
