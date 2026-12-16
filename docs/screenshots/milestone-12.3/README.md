# M12.3 · Event Horizon Walk and The Last Experiment

Run `npm run dev` and open `/?preview=singularity`. Enable ambience before entering to hear the score. The journey build still ends at the sealed dial in The Anomaly. The preview keeps its own laboratory Archive.

## Owner review

1. From the grand observatory turn east. Look for the sign above the low passage. The walk is open even on a fresh visit.
2. Follow the first straight to the flared viewing bay. Turn back to see the observatory. The sightline to the fixed black hole opens as the rail turns north.
3. At the next bay, aim at the cushion and use E or Inspect. Stay as long as you wish. P or Photo takes you to the local camera. Use E or Stand to leave.
4. Follow the tighter run of rings to the tall ivory entrance. Watch the last dial and the divisions in the deck. In the hall, walk around the transit, look back and approach the black opening.
5. Face the transit from the edge of its pedestal. Inspect, wait for the reading, then choose Begin the last experiment or Step away. Reduced motion skips alignment. The readiness message is the development limit. Dismiss it, repeat or walk back. R recovers the passage while exploring.

[Continuous Standard walkthrough with original sound](last-experiment.webm) · [Native measurements](walk-native.json) · [Reproduction procedure](../../TECHNICAL_PLAN.md#m123--event-horizon-verification)

## Gameplay views

| Region | Evidence |
| --- | --- |
| Departure | [Open entrance](entrance.png) · [First exterior view](reveal.png) |
| Promenade | [Hero](hero.png) · [Observatory exterior](observatory.png) · [Side-facing disk](shadow.png) · [Ring structure](rings.png) |
| Observation | [Bench](bench.png) · [Seated](seated.png) · [Brass and stone details](details.png) |
| Last hall | [Entrance](threshold.png) · [Hero](hall.png) · [Reverse](reverse.png) · [Dark opening](aperture.png) |
| Transit | [Close-up](instrument.png) · [Inspection](inspection.png) · [Preview boundary](ready.png) |
| Matched bridge | [Low](hero-low.png) · [Standard](hero-standard.png) · [High](hero-high.png) |
| Matched hall | [Low](hall-low.png) · [Standard](hall-standard.png) · [High](hall-high.png) |

These are gameplay renders. The still driver places a standing player on the plan at normal eye height and aims at fixed points. The seat uses the real inspection action. Photographs use the in-game PNG path. The two dialog frames are Chrome screenshots. The matched plates use the same 1440 × 810 viewport and preset-dependent drawing buffers. The film and route timings use normal movement input and collision with scripted head turns. No concept image supplies runtime scenery.

## Intel development laptop

Chrome 157.0.8103.78, Ubuntu 26.04.1 LTS, i5-4210U, approximately 8 GB RAM, ANGLE with Mesa Intel HD Graphics 4400 (HSW GT2) and OpenGL ES 3.2. The CPU governor reported schedutil. The laptop was on battery during the Low run. M12.2 used AC power. High is a compatibility observation. RTX 5060 Laptop performance remains unmeasured.

The driver measures requestAnimationFrame intervals including scheduling and input. The test uses sound with no recording. Low completes two round trips and holds a last view back at the gallery after walking out again. A single round trip covers the passage, east threshold, first bay, disk, hall, instrument activation, bend and return. The separate Quantum run starts at the desk with detections enabled at 5,000 hits/s. It resets roughly every 5.6 seconds to keep the corrected detector accumulating.

| Preset and workload | Drawing buffer | Seconds | FPS | p50 ms | p95 ms | p99 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Low walk | 1088 × 612 | 300.010 | 59.48 | 16.7 | 16.8 | 16.8 |
| Low Quantum | 1088 × 612 | 84.004 | 58.91 | 16.7 | 16.8 | 33.3 |
| Standard walk | 1280 × 720 | 139.153 | 55.51 | 16.7 | 33.3 | 33.4 |
| High walk | 1920 × 1080 | 139.869 | 31.48 | 33.3 | 50.0 | 66.6 |

Low clears the 50 FPS average requirement. The [M12.2 connected route](../milestone-12.2/README.md) averaged 59.54, 57.04 and 30.38 FPS respectively. The route, duration and power conditions differ, so differences cannot be assigned to the architecture alone. The optical sample began at version 1 with 3,963 events and ended at version 15 with 23,385. Both snapshots had 12 draws and 19,994 triangles.

### Snapshot costs

Each cell lists draws / submitted triangles. These are fixed observations along the route, not maxima. Small pose differences can change frustum membership.

| View | Low | Standard | High |
| --- | ---: | ---: | ---: |
| East door | 21 / 153,572 | 21 / 202,333 | 21 / 231,730 |
| Observatory exterior | 25 / 180,520 | 25 / 237,969 | 25 / 267,366 |
| Facing the disk | 28 / 156,206 | 28 / 218,862 | 24 / 242,038 |
| Hall and aligned instrument | 20 / 75,738 | 20 / 99,994 | 20 / 108,786 |
| Return bend | 21 / 170,428 | 21 / 227,877 | 21 / 257,274 |
| Observatory looking west | 53 / 138,426 | 53 / 175,059 | 53 / 214,600 |

On three further visits to the same views, Low held 79 geometries and 19 textures in Three.js. Standard and High held 79 and 21. The WebGL tracker held 376 buffers, 23 textures on Low or 25 on the other tiers, 17 programs and three framebuffers. Every tracked category reached zero on each unload. The tracker observes object creation, deletion and context loss. It cannot establish driver-resident bytes. The timing log contains no page or console errors.

The timed runs include the score, late dial and final activation. A subsequent boundary review expanded the visibility test for the original observatory at oblique angles and added collision boxes for projecting gallery trim. The frame-time table predates those two fixes. The gameplay plates, film and final regression suite use the revised boundaries.

## Comparison with the approved art

**[05 · Event Horizon](../../../concept-art/singularity/05-event-horizon.png).** The walk carries the sequence of circular ivory ribs, openwork supports, slender metal rails and radial floor inlays into real traversal. The painting layers the domes directly against the walk. Here, the [return view across the curve](far-return.png) separates them by several dozen metres. The final hall occupies the near left of the hero and a ring crosses part of the disk. The sky becomes most prominent near the seated bay. The integrated lights are small and the slanted shadows are baked. The paintings have more cable work, richer stone variation, denser stars and stronger reflected illumination. The upper glazing is much darker here.

**[06 · The Last Experiment](../../../concept-art/singularity/06-last-experiment.png).** The hall holds the transit and black opening on one axis. The stepped recess, pierced supports, tall side bays and brass floor plan remain legible behind the instrument. The visitor has a longer approach, so the transit appears smaller in the wide frame. The ribs and segmented crown have heavier junctions than the fluid arches in the painting. The reverse wall is plainer. Fixed pools and vertex shading leave less variation across the floor than the painted daylight. The brass has a restrained direct highlight and no reflected room image.

At Low, fine divisions blur sooner and thin rails can shimmer. Standard sharpens the chart and stars. High adds a softer halo and more finely segmented silhouettes. The shadow stays fixed in all three. Compare the [bay framing](side-bay.png), [early curve](side-curve.png) and the [last pointer beyond its scale](scope-index.png). Artistic acceptance remains with the owner.

## Verification and recovery log

- Baseline 7a48156 had a clean tree. The first prototype test stopped about 0.29 m short of the hall. Floating-point drift had left a microscopic gap between the last support rectangle and the door. A centimetre of overlap fixed it. The 10 Hz out-and-back test passed on the corrected prototype, the extended curve, the hall checkpoint and the full run. The earlier test requiring the east door to be closed was replaced with positive access at all four doors and solid jamb checks on both sides.
- The native graphics adapter was available outside the filesystem sandbox. ImageMagick's identify command was unavailable. File and FFmpeg inspection established both references as 2720 × 1530 PNGs. A mixed-format contact sheet displayed blank tiles, so the frames were also checked individually or in matching groups. The initial offline npm exec formatter lookup missed the local cache. An isolated offline install of the cached formatter in the ignored playtest directory succeeded. The dependency manifests are unchanged.
- The plate driver initially failed to import the TypeScript route in Node. Its type-stripping retry failed because this Node distribution omits that feature. Vite now loads the plan, keeping coordinates shared. Exploratory captures covered the exterior and hall separately. Final captures followed the roof and foundation revisions. The side-facing plate was repeated from a nearby spot after a ring obscured much of the shadow. The unchanged renderer shows the disk from all positions.
- Checkpoint typechecks passed. The first integration typecheck rejected reducedMotion on the Playwright fixture. The touch test now uses page media emulation. The subsequent typecheck passed. All 154 tests in 24 Vitest files passed. Vite built 46 production files. Searches of the output found no preview entry, readiness state, transit title or Event Horizon Walk label.
- The first development browser process ended with signal 15 before a playable case completed. The retry encountered its orphaned Vite listener on port 4179. After confirming the listener belonged to that run, we stopped it. The complete retry passed 12 development cases. The single production-only case skipped on Vite development as designed. Coverage includes all three scientific instruments and their paused values, detection, trajectories, Archive reload, pointer capture and release, touch, resize, photography, visibility, audio cleanup, the meridian bench, optical alignment, dismissal, repeated activation and reduced motion. No browser errors were collected. Node reported a terminal colour environment warning.
- The native performance run finished in one pass. Each timing segment and resource check was stored by atomic replacement. No baseline was overwritten.

## Recording verification

The [uninterrupted recording](last-experiment.webm) starts in the sheltered passage. It passes the east door at 0:15, looks back at the observatory at 0:37, faces the disk at 1:03 and enters the hall at 1:21. The visitor inspects the instrument, watches it align at 1:33, chooses Begin the last experiment, dismisses the preview boundary and walks away. The capture uses Standard at 1280 × 720. The audio tap takes the live stereo output of the gesture-enabled game graph.

The first capture process ended with signal 15 after the east door, before it saved a video. The second take recorded 3,059 Chrome screencast images in 106.676 seconds. The driver sampled those images at their arrival times into 2,560 VP9 frames at 24 FPS. It held the source frames in memory and removed its temporary Opus capture after encoding. No separate raw frame sequence remained when verification resumed. The finished WebM was preserved byte for byte.

The encoder exited successfully and reported one Opus packet-header error on the temporary input. A short source transient cannot be excluded. The [recording check](recording-check.json) includes the file hash, stream details and strict decode results. Both tracks end at 106.670 seconds. FFmpeg decoded the complete VP9 picture and 48 kHz stereo Vorbis audio with error escalation enabled, exit status zero and an empty error log. It returned all 2,560 video frames. The 8 kHz mono analysis copy measured −36.35 dBFS RMS and −24.08 dBFS peak. The quietest full second measured −55.67 dBFS RMS. Four-second visual sampling confirmed the continuous journey, instrument controls and return to walking. The interrupted verification resumed from the completed file without another recording or transcode.

## Production smoke and final scope

The two bounded [production smoke groups](production-smoke.json) passed all 11 selected cases with no failures or skips. The core group covered pointer lock, resize, settings, reset, strafing the corridor, simultaneous touch input, context loss and fallback, touch inspection, legacy progress, distribution notices and exclusion of both Singularity URLs. The transition group exercised Cold Storage and Anomaly in both directions with repeated resource checks, failed and interrupted lazy loads, and continuous Receiver and Memory Tide crossings. The intentional failed-load case verified recovery. The runner printed the same terminal colour warning as the development suite. The unrelated full campaign and optional production performance suites were outside the smoke selection.

The source checkpoints are a0c5bcf for traversal, 56e4fa6 for the exterior, b18aa5c for the hall and 55c5222 for integration and checks. The final evidence commit follows these checkpoints. The production registry and progress format are unchanged. There is no Void cinematic, ending, deployment or remote push.
