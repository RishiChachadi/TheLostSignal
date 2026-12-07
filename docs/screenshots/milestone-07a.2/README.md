# M07A.2 material realism and asset pipeline

The reference build is the approved M07A.1 commit `6254cc2`. The revised Gemini concept guides the board marks, worn timber, amber-lit upholstery and muted enamel. The original room layout and lighting support both sides of the comparison. [Revised concept](../../../concept-art/receiver-revised-gemini-concept.png) · [Asset inventory](../../ASSET_REGISTER.md) · [Material workflow](../../MATERIAL_PIPELINE.md)

## Matched visual review

The camera, lens, anomaly state and graphics preset match within each pair. Native Chrome rendered these at a 1200 × 750 CSS viewport with 1.5 emulated DPR. Low renders 1020 × 637 and Medium renders 1200 × 750, both with four MSAA samples on the Intel HD 4400. The standalone rig uses the same Receiver scene as production.

| View | Before | After | What to inspect |
| --- | --- | --- | --- |
| Opening hero | [Before](before/hero.png) | [After](after/hero.png) | Grain runs along the soffit and desk. The amber pool and dark blue vista retain their contrast. |
| Workstation | [Before](before/workstation.png) | [After](after/workstation.png) | Concrete casting marks, aged timber, and a warmer woven chair keep separate finishes under the lamp. |
| Receiver close-up | [Before](before/receiver.png) | [After](after/receiver.png) | Dark enamel, exposed hardware, Bakelite and glass read separately at the same angle. |
| Chair and flooring | [Before](before/chair-floor.png) | [After](after/chair-floor.png) | The muted weave reads against dry, scuffed slabs. Slab joints come from the geometry. |
| Archive cabinet | [Before](before/cabinet.png) | [After](after/cabinet.png) | Painted panels and pale handles frame more varied earth-tone bindings. |
| Piers and original staircase | [Before](before/stair-original.png) | [After](after/stair-original.png) | The shared concrete map gives the piers broad, directional form marks. The stair retains the same tread edges and silhouette. |
| Transformed staircase | [Before](before/stair-transformed.png) | [After](after/stair-transformed.png) | The tread UVs rotate with the original geometry. |
| Transitional passage | [Before](before/passage.png) | [After](after/passage.png) | Concrete retains fine variation across the turquoise corridor light. |
| Wall and receiver case detail | [Before](before/wall-detail.png) | [After](after/wall-detail.png) | Pores and light casting streaks are visible next to the existing seams. |
| Timber and hardware detail | [Before](before/timber-detail.png) | [After](after/timber-detail.png) | The desk grain continues lengthwise across horizontal surfaces. Hardware, rubber and painted parts have different responses. |

Medium detail verification includes the [receiver](before/receiver-medium.png) / [after](after/receiver-medium.png), [wall](before/wall-detail-medium.png) / [after](after/wall-detail-medium.png), [timber](before/timber-detail-medium.png) / [after](after/timber-detail-medium.png), and [chair and flooring](before/chair-floor-medium.png) / [after](after/chair-floor-medium.png). These views check positive-Y tangent normals, restrained sheen, and legibility under the original key and practical light. [Low capture counters before](before/measurements-native.json) · [Low capture counters after](after/measurements-native.json) · [Medium counters before](before/measurements-native-medium.json) · [Medium counters after](after/measurements-native-medium.json)

## Render and asset counts

| Matched static sample | Draw calls | Triangles | WebGL textures | Shader programs |
| --- | --- | --- | --- | --- |
| Low hero, M07A.1 | 30 | 40,346 | 11 | 14 |
| Low hero, M07A.2 | 34 | 40,346 | 12 | 14 |
| Medium close-ups, M07A.1 peak | 24 | 30,826 | 12 | 14 |
| Medium close-ups, M07A.2 peak | 28 | 30,826 | 20 | 15 |

The count rises by up to four draws where the soffit, metal hardware, Bakelite and rubber batches share the shot. The matched triangles stay the same. The texture count includes generated scene resources visible to the renderer. The material textures alone use an estimated 14.7 MiB on fresh Low and 20.7 MiB on Medium or High, compared with about 0.67 MiB and 1.33 MiB of authored procedural surfaces in M07A.1. The estimate assumes decoded RGBA8 with mip chains. The checked-in WebP payload totals 1,848,902 bytes, with 582,416 bytes for Low's five albedo maps. [Per-source storage and provenance](../../ASSET_REGISTER.md#m07a2-imported-surface-inventory)

The first hero render submitted from CPU in 764 ms before and 808 ms after. The first Medium close-up submitted in 936 ms before and 1,043 ms after. These are the first views in separate headless browser runs. Later stationary views' first submissions were 60–114 ms on Low and 134–182 ms on Medium after, reflecting shader and driver cache reuse across that capture sequence. The measured render durations can include shader compilation, texture allocation and scheduling. They are separate from both the app's entry-ready time and GPU execution time.

## Native frame pacing and loading

Ubuntu 26.04.1 LTS ran Chrome 157.0.8103.78 with ANGLE on the Intel HD Graphics 4400 and Core i5-4210U. The production preview ran a single foreground headless tab at 960 × 600 CSS pixels and 1.5 emulated DPR. The original controls drove the matched walkthrough through tuning, artifact inspection, the anomaly and the exit. Low continued into repeat traversals. These are browser-delivered animation intervals from one run per profile and build.

| Profile | Drawing buffer | Before / after duration | Median before / after | p95 before / after | Longest before / after |
| --- | --- | --- | --- | --- | --- |
| Low | 816 × 510 | 99.5 / 97.9 s | 16.7 / 16.7 ms | 16.8 / 16.7 ms | 316.6 / 83.3 ms |
| Medium | 960 × 600 | 38.1 / 38.1 s | 16.7 / 16.7 ms | 16.7 / 16.7 ms | 33.3 / 33.3 ms |
| High | 1344 × 840 | 40.3 / 40.1 s | 16.7 / 16.7 ms | 16.8 / 33.3 ms | 83.3 / 116.6 ms |

The final Low run delivered 5,868 frame intervals in 97.9 seconds, with a 16.8 ms maximum during repeat traversal. The final High run had 234 intervals above 25 ms compared with 114 on the baseline rerun. Its p95 was 33.4 ms during tuning and the exit route. Medium delivered the detailed materials at roughly 60 FPS in this sample.

The earlier M07A.1 report recorded an isolated 833.4 ms tuning frame. The baseline rerun showed a 316.6 ms tuning frame next to a 322 ms main-thread task. With the material pipeline, the longest Low tuning frame was 83.3 ms, next to a 78 ms task. The 833.4 ms interval did not recur in these samples. The browser counters identify first-use delays and main-thread proximity, with the cause of the original stall still unverified. [M07A.1 timing record](../milestone-07a.1/performance/low.json)

| Profile | Entry enabled before / after | Resource transfer at entry before / after | Final material response |
| --- | --- | --- | --- |
| Low | 1.74 / 1.65 s | 350 / 934 kB | 0.75 s |
| Medium | 1.14 / 1.53 s | 350 / 2,203 kB | 0.72 s |
| High | 1.68 / 2.24 s | 350 / 2,203 kB | 0.86 s |

These are loopback measurements from navigation start. Resource transfer excludes the HTML navigation and includes headers and encoded response bodies. A response end marks download completion. Decoding and GPU upload can occur later.

- [Low baseline](performance-before/low.json) · [Final](performance-after/low.json) · [Final raw intervals](performance-after/low-frames.json)
- [Medium baseline](performance-before/medium.json) · [Final](performance-after/medium.json) · [Final raw intervals](performance-after/medium-frames.json)
- [High baseline](performance-before/high.json) · [Final](performance-after/high.json) · [Final raw intervals](performance-after/high-frames.json)

## Verification

TypeScript, all 45 Vitest checks, the production build, 13 production smoke tests, the digital audio probe and three native walkthrough benchmarks passed. The development-only letter test was skipped in the production suite. The browser tests exercised the original progression, pointer-lock and touch paths, context recovery, old saves, settings, and production privacy. In the texture fallback check, the game entered exploration while the cast image was still pending. The server then returned a missing cast image and corrupt payloads for the other four albedo files. The player reached and opened the receiver using the neutral materials.

## Remaining geometry limits and M07A.3 recommendations

The desk edges, chair padding, drawer joins, hardware silhouettes and cable bends still come from the original low-poly primitives. The cast joints and tread shapes are simplified, and grazing views can show some repeated pattern on large flat faces. Cloth improves the cushion surface while its profile and piping retain their existing shapes. The CRT glass uses a local reflection cue and existing display rendering.

For M07A.3, prioritize the desk edge and drawer joinery, the chair cushion profile, and the receiver and headphone silhouettes. Keep the measured bounds and the short-range inspection targets as the fit check. Close-up texture fidelity will benefit most from better edge profiles and construction details on those few focal props.

## Reproduce

To repeat the baseline, start with a separate checkout of `6254cc2` and copy the current capture entry source and script into it. Run the visual script with `before` in that checkout and `after` in the final checkout. The QA fixtures build separately from the production app.

```sh
RECEIVER_MILESTONE=07a.2 PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 \
  node scripts/receiver-capture/capture.mjs after
RECEIVER_MILESTONE=07a.2 RECEIVER_QUALITY=medium PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 \
  node scripts/receiver-capture/capture.mjs after receiver wall-detail timber-detail chair-floor

npm run typecheck
npm test
npm run build
RECEIVER_BENCHMARK=1 RECEIVER_BENCHMARK_LOW_MS=90000 RECEIVER_AUDIO_REVIEW=1 \
RECEIVER_EVIDENCE_DIR=docs/screenshots/milestone-07a.2/performance-after \
PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 npm run test:e2e
```
