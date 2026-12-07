# Milestone 07A.1 cinematic visual foundation

Milestone 07 was verified before this pass and preserved at Git commit `518b8ac`. The revised Gemini Receiver image is the primary art reference for this pass. The original hero and reverse views and floor plan govern architecture. [Revised concept](../../../concept-art/receiver-revised-gemini-concept.png) · [Milestone 07 verification](../milestone-07/README.md)

## Matched visual review

Chrome rendered both sets at 1200 × 750 CSS pixels and 1.5 emulated device pixel ratio on the Intel HD 4400. Low quality rendered 1020 × 637 pixels in both sets. Each pair uses the same camera position, aim, lens, quality and progression state. The stair views share a camera. The passage starts with the door already open, and the exit view shows it closed.

| View | Milestone 07 | M07A.1 | Visual change |
| --- | --- | --- | --- |
| Opening composition | [Before](before/hero.png) | [After](after/hero.png) | Amber ceiling bounce and a warm desk frame a cooler room and the ringed planet. |
| Workstation | [Before](before/workstation.png) | [After](after/workstation.png) | The practical light reaches the concrete around the desk and separates metal, wood and paper by material and color. |
| Cosmic vista | [Before](before/vista.png) | [After](after/vista.png) | The planet has a defined limb and brighter rings. Near piers and cables read in front of distance fog, faint stars and dust. |
| Original staircase | [Before](before/stair-original.png) | [After](after/stair-original.png) | Cool directional highlights pick out tread edges against the mist and piers. |
| Transformed staircase | [Before](before/stair-transformed.png) | [After](after/stair-transformed.png) | The same grading lights the rotated geometry and separates the horizontal sweep from the background. |
| Archive and exit | [Before](before/exit.png) | [After](after/exit.png) | Warm jambs and varied concrete break up the cooler archive wall and paving. |
| Transitional passage | [Before](before/passage.png) | [After](after/passage.png) | Turquoise rails lead toward a framed, mist-lit horizon. A narrow reflected sheen repeats that direction in the water. |

## Renderer audit

| Setting | Milestone 07 | M07A.1 |
| --- | --- | --- |
| Working and output space | Linear-light shading, sRGB output | Same. Color textures decode from sRGB. Normal, specular and density data stay linear. Scene shaders apply tone mapping and output conversion. |
| Tone mapping and exposure | ACES Filmic, 1.13 | ACES Filmic, 1.04. The lower fixed exposure holds some highlight detail under the brighter local light. |
| Antialiasing | Disabled, 0 samples | WebGL drawing-buffer MSAA, 4 samples negotiated by native Chrome on the target GPU. Soft star sprites and mip-filtered ring bands complement geometry multisampling. |
| Resolution | DPR caps 0.85 / 1.00 / 1.40 | Same caps and 1.85 million pixel budget. The game diagnostics now report actual WebGL buffer dimensions. |
| Quality additions | Medium haze and material detail, High cached lamp shadows | Same profiles. Low uses a Lambert concrete pass, hardware multisampling and world-space meshes without fullscreen post-processing or film grain. |

M07A.1 adds light samples to the original concrete surfaces and reuses the static batches. The room bake stores broad ambient occlusion and bounce as color multipliers. It approximates light spill at the workstation, canopy, exit and passage, with the local spotlight still lighting the receiver. The planet adds a small atmospheric shell, and the sky uses one star batch and one seeded dust texture.

## Production frame delivery

The target laptop ran Ubuntu 26.04.1 LTS, Chrome 157.0.8103.78, and ANGLE on the Intel HD Graphics 4400 with the Core i5-4210U and the `schedutil` governor. The single foreground headless tab used 960 × 600 CSS pixels, 1.5 emulated DPR, and four MSAA samples. The walkthrough exercised normal controls from a fresh save through tuning, artifact inspection, the anomaly, and the passage. Timings are browser animation-frame intervals. Artifact inspection draws on demand.

| Profile | Walkthrough | Drawing buffer | Median | p95 | p99 | Longest |
| --- | --- | --- | --- | --- | --- | --- |
| Low | 90.2 s | 816 × 510 | 16.7 ms | 16.8 ms | 33.4 ms | 833.4 ms |
| Medium | 41.3 s | 960 × 600 | 16.7 ms | 16.8 ms | 33.3 ms | 100.0 ms |
| High | 45.5 s | 1344 × 840 | 16.7 ms | 33.4 ms | 50.0 ms | 83.3 ms |

On Low, the longest interval coincided with an 838 ms main-thread task during the opening of tuning. The final exit and repeated traversal phases had p95 values of 16.7–16.8 ms and peaks of 33.4 ms. High delivered more late frames, especially during tuning. Its p95 was 33.3 ms on the exit route and 50.0 ms during tuning.

A 289.5-second Low run before the final depth-order adjustment covered 14 additional return laps with a 16.7 ms median and p95. The repeated traversal phase peaked at 50.0 ms. Medium and High also completed that first pass. The two runs used the same laptop and settings and represent separate samples of scheduling and startup behavior. [Earlier Low run](performance/pre-depth-order/low.json) · [Earlier Medium run](performance/pre-depth-order/medium.json) · [Earlier High run](performance/pre-depth-order/high.json)

- [Low summary](performance/low.json) and [raw intervals](performance/low-frames.json)
- [Medium summary](performance/medium.json) and [raw intervals](performance/medium-frames.json)
- [High summary](performance/high.json) and [raw intervals](performance/high-frames.json)

## Isolated graphics costs

The capture rig ran four separate 30-second traversals at 1200 × 750 CSS pixels with 1.5 emulated DPR. Each pair holds the camera path, profile and buffer size constant. The timings are wall-clock intervals between renders and include browser scheduling. The short samples show the costs on this laptop.

| Profile and change | Drawing buffer | Median | p95 | Intervals above 33.3 ms |
| --- | --- | --- | --- | --- |
| Low with 4× MSAA | 1020 × 637 | 16.7 ms | 23.6 ms | 20 / 1,730 |
| Low with MSAA disabled | 1020 × 637 | 16.7 ms | 20.8 ms | 4 / 1,786 |
| High with cached practical shadow | 1680 × 1050 | 22.7 ms | 38.5 ms | 134 / 1,242 |
| High with practical shadow disabled | 1680 × 1050 | 21.9 ms | 36.3 ms | 110 / 1,304 |

Multisampling preserved the median on Low and increased long intervals in this comparison. At the larger High buffer, p95 exceeded the 33.3 ms threshold with both shadow settings. The High profile's pixel count and effects leave less headroom at elevated DPR. [Low with MSAA](after/measurements-native-traversal.json) · [Low without MSAA](after/measurements-native-traversal-no-msaa.json) · [High with lamp shadow](after/measurements-native-high-traversal.json) · [High without lamp shadow](after/measurements-native-high-traversal-no-shadow.json)

## Remaining asset limits

Concrete weathering and formwork still use repeatable procedural maps. Wood, metal, paper and upholstery remain simplified meshes with authored finishes. Light spill approximates indirect illumination, and static lighting lacks detailed prop-by-prop bounce. Water uses procedural highlights and the exit slot uses a local backdrop inside the Receiver scene. The revised concept's scuffing, close-up texture fidelity, and altered vista framing remain beyond this pass.

## Verification

TypeScript, all 44 Vitest checks, and the production build passed. Native Chrome passed all 12 production smoke tests and the digital audio probe on the final build. The development-only letter preview was skipped in the production suite. The core route and the matched captures checked the browser console.

An initial audio review overshot the fixture's stop near the desk, and the traversal smoke test assumed a fixed number of graph creations during a rapid mute and pause. The browser harness now leaves clearance for the sampled player position and checks live audio contexts after each transition. [Final audio samples](performance/audio-levels.json)

## Reproduce

Capture the final render with the existing QA entry point. To reproduce the baseline in a separate checkout, use commit `518b8ac` with the two current capture-script files copied into it. These scripts build a standalone review page against the same scene code.

```sh
RECEIVER_MILESTONE=07a.1 PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 \
  node scripts/receiver-capture/capture.mjs after

npm run build
RECEIVER_BENCHMARK=1 RECEIVER_BENCHMARK_LOW_MS=90000 RECEIVER_AUDIO_REVIEW=1 \
RECEIVER_EVIDENCE_DIR=docs/screenshots/milestone-07a.1/performance \
PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 npm run test:e2e
```

The effects probe uses a 30-second repeatable route through the room. The Low pair varies only canvas MSAA. The High pair varies only the cached lamp shadow while keeping the High profile and MSAA in both runs.

```sh
export RECEIVER_MILESTONE=07a.1 PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1
export RECEIVER_METRICS_ONLY=1 RECEIVER_TRAVERSAL_SECONDS=30
RECEIVER_QUALITY=low node scripts/receiver-capture/capture.mjs after traversal
RECEIVER_QUALITY=low RECEIVER_CAPTURE_MSAA=0 node scripts/receiver-capture/capture.mjs after traversal
RECEIVER_QUALITY=high node scripts/receiver-capture/capture.mjs after traversal
RECEIVER_QUALITY=high RECEIVER_CAPTURE_SHADOW=0 node scripts/receiver-capture/capture.mjs after traversal
```
