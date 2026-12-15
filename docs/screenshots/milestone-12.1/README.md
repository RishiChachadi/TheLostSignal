# M12.1 · The Singularity review

Start with the [approved observatory concept](../../../concept-art/singularity/01-observatory.png), [rendered hall](03-hero.png), [seated observation](08-seated.png) and [continuous walkthrough](arrival-to-observation.webm). The playable version retains the lensed silhouette, champagne-brass instrumentation, floor charts and curved glazing. It places the lens in an axial panorama at the end of a longer, darker room. The concept has a brighter upper storey, denser layered architecture, more glass around the sides and a greater apparent black hole diameter. The runtime uses single-pass glazing, supportive ribs and an unobstructed floor route. Art approval is pending.

## Observatory photographs

These are actual WebGL screenshots exported through the game’s photograph control. The source shots use a common 1440 × 810 viewport. The preset plates use the same camera pose and a frozen accretion phase.

| View | Evidence |
| --- | --- |
| Sheltered arrival and first revelation | [Arrival](01-arrival.png) · [Revelation](02-revelation.png) |
| Hall, reverse view and panorama | [Hero](03-hero.png) · [Reverse](04-reverse.png) · [Glazing](05-glazing.png) |
| Human-scale instruments | [Armillary](06-armillary.png) · [Telescope](07-telescope.png) |
| Bench and architectural detail | [Seated](08-seated.png) · [Stone and brass](09-materials.png) |
| Closed connections | [Experiment entrances](10-chambers.png) · [Event Horizon Walk](10b-departure.png) |
| Matched quality | [Low](11-quality-low.png) · [Standard](12-quality-standard.png) · [High](13-quality-high.png) |
| HUD-free photograph | [Cinematic](14-cinematic.png) |

The [walkthrough](arrival-to-observation.webm) follows real input and collision from the arrival passage through the reveal, then approaches and activates the observation bench. The audit driver supplies a smooth look-down for the inspection. The file is a silent gameplay capture.

## Celestial laboratory

[Front and High](celestial/high.png) · [Oblique](celestial/oblique.png) · [Close](celestial/close.png) · [Wide](celestial/wide.png) · [Low](celestial/low.png) · [Standard](celestial/standard.png) · [Camera motion and live disk](celestial/laboratory.webm)

[Raw isolated native measurements](celestial/measurements-native.json). Higher tiers use the same black hole position, dimensions and base shader. The lab’s 960 × 540 CSS viewport yields 816 × 459 on Low and 960 × 540 on Standard and High. The initial native rerun produced the corrected upper/lower orientation after comparison with the visual reference.

## Native Chrome / WebGL 2 measurements

Native Chrome 157.0.8103.78 reported `ANGLE (Intel, Mesa Intel(R) HD Graphics 4400 (HSW GT2), OpenGL ES 3.2)` on the i5-4210U development laptop. Low used repeated walking circuits between the passage, floor charts and bench over 300.019 s. Standard and High each sampled 15 s through those landmarks. Local build and browser QA jobs also ran during part of the Low session. The isolated lab figures are short samples. These are presentation frame intervals from `requestAnimationFrame`, including refresh quantization. They do not isolate GPU shader time.

| Scene | Preset | Actual buffer | FPS | Median / p95 / p99 (ms) | Draws / triangles |
| --- | --- | --- | ---: | --- | --- |
| Observatory | Low | 1088 × 612 | 54.11 | 16.7 / 33.3 / 33.5 | 9 / 51,182 |
| Observatory | Standard | 1280 × 720 | 51.23 | 16.7 / 33.4 / 33.4 | 9 / 59,266 |
| Observatory | High | 1920 × 1080 | 24.39 | 33.4 / 66.7 / 83.3 | 9 / 69,446 |
| Celestial lab | Low | 816 × 459 | 60.00 | 16.7 / 16.7 / 16.8 | 1 / 720 |
| Celestial lab | Standard | 960 × 540 | 60.00 | 16.7 / 16.8 / 16.8 | 1 / 720 |
| Celestial lab | High | 960 × 540 | 60.00 | 16.7 / 16.7 / 16.8 | 1 / 720 |

The observatory reported nine geometries and seven textures in Three.js across presets. WebGL tracking reported three framebuffers, eleven textures, forty-four buffers and eight programs. Three unload/reload cycles per tier returned all tracked WebGL counts to zero on unload and restored the same counts on re-entry. The isolated renderer owns one geometry and three texture atlases, with no custom framebuffer. A GPU timer or shader compilation breakdown was unavailable in these samples. First observed play frames took 353 ms, 678 ms and 436 ms respectively, including browser automation and scene readiness.

See the [raw observatory metrics and all resource samples](observatory-native.json). The Omen RTX 5060 1080p/60 target is pending hardware availability.

## Verification record

TypeScript, the production build and all 129 Vitest tests passed. The final native development Playwright run passed five checks covering walking and jumping, seated look, inspection, photography, pointer-lock release, resize, reset, unloading, hidden rendering, reduced motion and audio cleanup. The production exclusion case skips under the development server selection.

The first sandboxed browser run could neither bind Vite’s loopback port nor launch Chrome because of restricted operations. The native rerun used the local Intel adapter. An initial test compile found untyped shader inspection and nullable texture arrays in the new tests. The next typecheck passed after those were corrected. Early preview runs overlapped live source updates, included an invalid numeric string for Playwright’s range input, and exposed Chrome’s synthetic-tap suppression when a toolbar tap immediately followed a CDP drag. The final run used a stable server, a valid range value and separate touch gesture and toolbar tests. A provisional film encoder was stopped and replaced with real-time encoding. The final walkthrough plays through one uninterrupted route. A last floor revision reversed the grout inset where adjacent floor tiles previously overlapped. Tessellation and resource allocations were identical to the native sample.

Ten selected production-preview smoke tests passed across the Receiver, Memory Tide, Cold Storage, The Anomaly and Singularity exclusion. They covered corridor traversal, off-platform recovery, short-range inspection, settings, resize, pointer-lock release, reset, WebGL fallback, private-content exclusion and the World 00–03 connections. The combined initial production batch stopped after the Anomaly round trip passed and left its preview server running. Subsequent batches used separate local ports. The external-request assertion reported the alternate local origin because it expects port 4179. The final retry used port 4179 with the original assertions and passed. The other existing Playwright cases and opt-in preset benchmarks were outside the selected smoke run.
