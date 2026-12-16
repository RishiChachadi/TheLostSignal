# M12.4 · Production Singularity

The production route runs from the Receiver through Memory Tide, Cold Storage and The Anomaly. At The Anomaly's final dial, enter The Singularity and turn back at the matching ivory dial to return. The three laboratories are optional. The east promenade leads to the transit instrument, where activation confirms readiness and offers **Step away**.

The production Archive retains the established discovery IDs and distinguishes the models' observations from their fictional anomalies. The project imports eligible preview observations once per browser profile. The preview uses its original local storage key.

[Production design](../../SINGULARITY_DESIGN.md#m124--the-production-route) · [Blender ring handoff](../../SINGULARITY_ASSET_INTEGRATION.md) · [Verification commands](../../TECHNICAL_PLAN.md#m124--production-singularity)

## Gameplay evidence

| Moment | Capture |
| --- | --- |
| The Anomaly | [Approach to the dial](anomaly-dial.png) |
| Production arrival | [Ivory corridor](singularity-arrival.png) · [Grand Observatory](observatory.png) |
| Optional experiments | [Relativity](relativity.png) · [Quantum](quantum.png) · [Chaos](chaos.png) |
| Permanent Archive | [Imported observations](archive.png) |
| Event Horizon Walk | [Exterior rings](event-horizon-walk.png) |
| The Last Experiment | [Hall approach](last-experiment.png) · [Readiness](readiness.png) |
| Reverse transition | [Terminal platform return](reverse-transition.png) |

Browser captures use the production build and the ordinary game controls. The fresh driver reads the game's existing diagnostics for navigation and does not set position, progress or discovery state. Targeted tests start from arrival fixtures. The initial full run reached the Anomaly dial on a fresh save. Its subsequent lazy-load failure coincided with replacing the build output during the test. The next attempt loaded Memory Tide, but the five-second assertion expired before its diagnostics appeared. Subsequent tests use a fixed production output and a 30-second allowance at earlier thresholds.

The 92-second continuous production walkthrough begins at The Anomaly's dial and records the threshold, arrival, observatory, bridge and final instrument through readiness and dismissal. The opening checkpoint uses a terminal-platform save. The fresh gameplay validation covers the full five-world journey separately. The clip is a silent visual review. The M12.3 recording demonstrates the score and apparatus audio. [Production walkthrough](production-walkthrough.webm) · [M12.3 recording with audio](../milestone-12.3/last-experiment.webm)

The browser saved 2,713 timestamped JPEGs locally before encoding. The final VP9 WebM contains 1,840 frames at 20 FPS and 960 × 600. Its complete strict FFmpeg decode passed. The source frames and timing manifest remain in the ignored local evidence folder. [Recording verification](recording-check.json)

## Production verification

The fresh run reached readiness in 497.665 seconds. The four earlier worlds, the restored Cold Storage gate and the terminal dial were all traversed on the same save. The save unlocked all five worlds and retained the earlier discoveries. The final transit was reachable with all three laboratories untouched. After reloading, the visit started in the ivory corridor and the reverse dial saved The Anomaly's terminal return anchor. The journey reported no console errors. [Fresh journey data](fresh-journey.json)

The independent production route used all three laboratory consoles, inspected each fictional recorder, took an in-game PNG from the meridian bench, operated the final transit and verified the three records after reload. The touch case used three swipes and the Inspect button to return through the dial under reduced motion. The migration fixture imported three unique observations while keeping its original Cold Storage save and progression.

Across three round trips, the corridor held 9 geometries and 7 textures, and the terminal view held 17 geometries and 3 textures. Both kept one mounted canvas. The maximum observed audio context count was one, and mute returned it to zero. The first grouped smoke process reached its outer timeout after writing the transition report, while several individually completed smoke cases had already passed. [Transition resource samples](transition-resources.json)

TypeScript and the production build passed on the final source. Vitest passed 155 tests in 24 files. The production build matched the frozen browser test build byte for byte. The original benchmark/test driver retries included a malformed range-fill value and a time allowance too short for a laboratory approach. These were corrected before running the full production route.

The preview tool and console audit object remain development-only. The production Archive shows only the approved records. The final readiness message offers normal exploration. See the design and architecture documents for the M13 handoff and this milestone's GLB compatibility work.

## Final native performance

Chrome 157.0.8103.78 on Ubuntu 26.04.1 LTS used ANGLE with Mesa Intel HD Graphics 4400 and OpenGL ES 3.2. The i5-4210U laptop used the schedutil governor and AC power for these samples. The driver used the shipped build, audio enabled, normal walking and interactions, and a single browser worker. It observed requestAnimationFrame intervals and reported Three.js draw and triangle counts at the selected views. The samples include application, input and browser time.

| Preset | Buffer | Elapsed | FPS | p50 ms | p95 ms | p99 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [Low](low-native.json) | 1088 × 612 | 300.04 s | 59.86 | 16.7 | 16.8 | 16.8 |
| [Standard](standard-native.json) | 1280 × 720 | 199.40 s | 55.82 | 16.7 | 33.3 | 33.4 |
| [High](high-native.json) | 1920 × 1080 | 218.17 s | 26.38 | 33.4 | 50.1 | 66.7 |

Low cleared the project acceptance target of 50 FPS. It toured all three laboratories, the promenade, the seated observation and the final transit. It walked back along the promenade and approached the hall again. Standard and High ran one complete chapter round trip. The original Low attempt stopped after a missed camera turn because the driver read a stale walking heading after standing up. The retry waits for the newly published heading and runs with tracing disabled. Standard's [first sample with tracing](standard-traced-native.json) measured 46.90 FPS. The untraced sample is close to the previous milestone's 55.51 FPS Standard result. High retained the tracing configuration and ran the longer laboratory route. Intel High is a compatibility measurement. The RTX 5060 Omen remains unmeasured.

The timed views vary with exact aim and frustum membership. Each report includes the sampled camera pose, draw calls and triangle count. The production branch keeps the corrected visibility and collision rules, retains the procedural scene, and applies the same authored High tier.

## Browser closeout

All 11 selected production cases passed across the fresh journey, chapter controls, touch, save migration, core smoke, diagnostic exclusion, repeat transitions and recording runs. The 12 development cases also passed. The production-only exclusion case skipped on the development server and passed separately in production. One development process ended with signal 15 after its first seven cases, and the remaining five passed in a bounded retry. The grouped production smoke timeout likewise left five completed cases. The two remaining production cases passed in their own run. The Node runner emitted terminal colour environment warnings. Full production campaigns outside the selected route and smoke coverage were outside this verification run. [Individual test results](verification-results.json)
