# M12.1A observatory refinement

## Baseline and direction

The [baseline plates](before/) were captured on commit `d84c67445127112681ac6b2e215b056f7f652681` using the same review driver, viewport, quality and camera poses as the refinement plates. The [approved Gemini observatory](../../../concept-art/singularity/01-observatory.png) shows ivory structure with darker slots between the ribs, a luminous disk higher in the glazing, and floor charts with consistent visual weight.

In the [grazing baseline](before/18-inlay-grazing.png), the concentric rings break even where they cross no other geometry. The 11–47 mm raised rings and 19 mm tick marks readily project below one pixel with the existing non-MSAA canvas. Some separate trim pieces also overlap at the same height, especially where tick marks meet linear strips. The stone grout correction from M12.1 had already removed overlap between adjacent tiles. Move the astronomical artwork and baked contact lighting into a common mipmapped, anisotropically filtered floor surface.

The refinement keeps the approved wall, gallery and traversal envelopes. Layer stone within those bounds, darken concealed joins, detail both faces of the calibration screen, and shift the apparent celestial framing using scene coordinates and the existing lens shader. Use the M12.1 benchmark route and the existing gallery and instrument placements for the comparison.

## Matched plates

The camera positions, 1440 × 810 review viewport and paused accretion phase match across the hall plates. The isolated camera uses the same 960 × 540 view in both versions. The natural seated pair allows each version to aim at its own centre.

| View | M12.1 | M12.1A |
| --- | --- | --- |
| Arrival corridor | [Before](before/01-arrival.png) | [After](after/01-arrival.png) |
| Calibration screen approached from the hall | [Before](before/15-arrival-return.png) | [After](after/15-arrival-return.png) |
| Initial revelation | [Before](before/02-revelation.png) | [After](after/02-revelation.png) |
| Main observatory | [Before](before/03-hero.png) | [After](after/03-hero.png) |
| Seated at a fixed gaze | [Before](before/08-seated.png) | [After](after/08-seated.png) |
| Natural seated view | [Before](before/08b-seated-natural.png) | [After](after/08b-seated-natural.png) |
| Reverse interior | [Before](before/04-reverse.png) | [After](after/04-reverse.png) |
| Architectural arches | [Before](before/16-arches.png) | [After](after/16-arches.png) |
| Gallery supports | [Before](before/17-gallery.png) | [After](after/17-gallery.png) |
| Floor inlays at grazing angle | [Before](before/18-inlay-grazing.png) | [After](after/18-inlay-grazing.png) |
| Armillary sphere | [Before](before/06-armillary.png) | [After](after/06-armillary.png) |
| Telescope | [Before](before/07-telescope.png) | [After](after/07-telescope.png) |
| Chamber entrances | [Before](before/10-chambers.png) | [After](after/10-chambers.png) |
| Isolated celestial close-up | [Before](before/19-celestial-close.png) | [After](after/19-celestial-close.png) |
| Low | [Before](before/11-quality-low.png) | [After](after/11-quality-low.png) |
| Standard | [Before](before/12-quality-standard.png) | [After](after/12-quality-standard.png) |
| High | [Before](before/13-quality-high.png) | [After](after/13-quality-high.png) |

Supplemental floor views show the charts [close up](after/20-inlay-close.png), at grazing angles on [Low](after/18-inlay-grazing-low.png) and [Standard](after/18-inlay-grazing-standard.png), and at normal walking distance in the matched preset plates. The [independently framed celestial close-up](after/19b-celestial-close-natural.png) follows the new higher centre.

The [continuous walkthrough with original game ambience](after/arrival-to-observation.webm) starts in the sheltered corridor and ends at the bench. The driver walks with game input and supplies a smooth downward glance to select the bench. The soundtrack is captured from the running Web Audio graph.

## Artistic self-review

The stronger areas are the bench composition and the way the ivory frames separate the room from the window. The main viewpoint keeps enough of the dark shadow clear to read the black hole independently of the instruments. The floor charts have a continuous silhouette at walking height and the armillary and telescope now carry more plausible joints, dials and optical layers.

The Gemini concept has heavier sculptural roof loops, galleries that wrap further into the foreground, more varied local pools of indirect light, and instrument ornament beyond the current playable detail. The refinement preserves the existing one-way hall and two scenic side galleries. Its shadows use authored gradients and contact lighting, so they have less directional intricacy than the painting. The brighter arc and the surrounding disk still use analytical images of one disc model. Artistic acceptance remains with the owner.

## Native Intel comparison

Chrome 157.0.8103.78 reported ANGLE with Intel HD Graphics 4400 (HSW GT2). The application and driver used the same gameplay route and resolutions as the [M12.1 report](../milestone-12.1/README.md#native-chrome--webgl-2-measurements). Low ran for 300.009 s and completed repeated floor circuits. Standard and High used the corresponding 15 s route. M12.1 reported other local QA jobs during part of its run and the refinement sample overlapped a short compiler check. The measurements are observed presentation intervals and do not isolate GPU shader time or attribute the change to a single effect.

| Preset and actual buffer | M12.1 FPS | M12.1A FPS | M12.1 p50 / p95 / p99 ms | M12.1A p50 / p95 / p99 ms | Triangles before → after |
| --- | ---: | ---: | --- | --- | --- |
| Low 1088 × 612 | 54.11 | 59.91 | 16.7 / 33.3 / 33.5 | 16.7 / 16.7 / 16.8 | 51,182 → 61,532 |
| Standard 1280 × 720 | 51.23 | 57.28 | 16.7 / 33.4 / 33.4 | 16.7 / 16.8 / 33.4 | 59,266 → 71,081 |
| High 1920 × 1080 | 24.39 | 32.45 | 33.4 / 66.7 / 83.3 | 33.3 / 50.0 / 50.1 | 69,446 → 83,074 |

The scene held nine draws, nine geometries, three tracked framebuffers, forty-four tracked buffers and eight programs. Low reported seven Three.js textures and eleven tracked WebGL textures. Standard and High reported eight and twelve with the normal map. Each preset completed three unload/reload cycles. All tracked buffers, textures, framebuffers and programs returned to zero after every unload. See [raw measurements](after/observatory-native.json). RTX 5060 measurements remain pending hardware access.

## Verification record

TypeScript, the production build and the complete 132-test Vitest suite passed. A SHA-256 comparison of every compiled production file matched the M12.1 build. Six native development Playwright tests passed. They covered movement and jumping, seated look and recovery, photography, pointer lock, resize, touch, audio cleanup, reduced motion, hidden rendering and repeated celestial canvas recreation. The production-only exclusion case skips under the development server.

The first typecheck identified one obsolete import left by the floor refactor. Removing the import resolved it without changing runtime output. The walkthrough’s first Opus packaging pass produced a packet warning. The final 21.45 s file retains the gameplay video stream, has a Vorbis track made from the original game recording, and decodes through its end with FFmpeg’s strict error mode. The decoded track measured −35.1 dB mean and −27.0 dB peak before its final timestamp normalization.

The first production pass overlapped three native browser jobs. The Receiver pointer-lock test timed out while comparing post-turn movement. The Receiver to Memory Tide route missed the inspection prompt, the continuous threshold route timed out, and the Cold Storage route ran past its 10-second transition wait. The Anomaly route exceeded its 250-second case timeout. Six other production cases passed in that pass, including legacy save migration, the HTML fallback, private-content exclusion and both Singularity URLs. The follow-up runs use one browser job at a time and preserve the original assertions.

All five cases passed on serial rerun. In total, eleven selected production smoke cases passed across the Receiver, Memory Tide, Cold Storage, The Anomaly and development-preview exclusion. The other existing Playwright cases and opt-in preset benchmarks were outside this verification run. The matched native review and benchmark recorded no page or console errors.
