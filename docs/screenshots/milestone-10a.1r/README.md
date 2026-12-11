# M10A.1R · Cold Storage exterior review

![Cold Storage terrace in High](08-cinematic.png)

The capture above is the PNG exported by the game’s photography mode. The camera is on the arrival terrace at eye position `(-10.24, 4.94, 2.22)`. This view is reachable from the restoration room through ordinary play.

## Baseline and matched evidence

Antigravity’s M10A.1 was inherited from clean master at `45c0d3e`, after the playable M10 baseline at `4d9a143`. It had the three layers of ridged terrain, rock and snow vertex colors, clustered three-tier spruces, outpost and tram, snow fillets, blue-hour lighting, and the existing playable facility and bench. The committed visual evidence and timing summary accompany that implementation. The timing file contains no build digest, browser trace, sampler or build identity. Its measurements remain historical. The new matched samples use a production build made from the untouched `45c0d3e` checkout. [Inherited captures and measurements](../milestone-10a.1/README.md) · [M10 evidence](../milestone-10/README.md)

| View | M10A.1 at the matched pose | M10A.1R High |
| --- | --- | --- |
| Arrival terrace | [Before](baseline-45c0d3e/01-hero-terrace.png) | [After](01-hero-terrace.png) |
| Panorama | [Before](baseline-45c0d3e/02-mountain-panorama.png) | [After](02-mountain-panorama.png) |
| Reverse exterior | [Before](baseline-45c0d3e/03-reverse-exterior.png) | [After](03-reverse-exterior.png) |
| Seated observation | [Before](baseline-45c0d3e/05-observation-bench.png) | [After](05-observation-bench.png) |

Additional views cover the [staircase](04-staircase.png), [forest detail](06-forest-detail.png) and [rock and snow](07-rock-and-snow.png). The arrival terrace preset comparison uses the same composition in [Low](09-quality-low.png), [Standard](09-quality-standard.png) and [High](01-hero-terrace.png). The captures use a 1280 × 720 browser viewport and reduced motion for stable snowfall positions, with each preset’s ordinary resolution scale. Pose and renderer metadata are recorded locally. [Capture metadata](capture-metadata.json) · [Baseline capture metadata](baseline-45c0d3e/capture-metadata.json)

## Comparison with the approved concepts

| Area | M10A.1 assessment | M10A.1R result and limits |
| --- | --- | --- |
| Geology and scale | The panorama was enclosed by one dominant smooth mass. The same forms occupied the terrace and bench views. | A serrated eastern cirque now fills the terrace opening, with a softer range beyond the panorama and stronger exposed faces. Close terrain still shows the regularity of a height field, especially on long steep slopes. |
| Snow and rock | Light and dark broadly separated snow from rock, but slope patterns and deck drifts tended to read as smooth, continuous bands. | Variable drifts hug the facility edges. Height, slope, bedding and finer mineral grain separate ridge faces and snow-filled gullies. The concept has more granular snow and exposed bedrock at the walkway scale. |
| Forest and haze | The clustered layout improved on M10, though the conical stacks and low density read as markers. The fog declaration was on a group instead of the scene. | Shared branch meshes and per-instance scale and rotation form clear groves. Scene fog and a height-dependent valley component separate depth. The concept contains deeper, more continuous forests and more broken mist. |
| Facility and composition | The main geometry, warm-light placement and glazing followed the concept, but glazing was dim and the scene read predominantly blue. | Warm lamp emitters and brighter archive glazing pull the eye along the deck. Deeper anchoring and the closer cliff shape make the reverse view feel more embedded. The concept has heavier weathering and finer industrial hardware. |
| Bench | Much of the seat view was a broad, near slope, with the outpost isolated in blue. | The guardrail frames a differentiated valley and retains the original seated pose. Warm light remains visible across the valley and the tram supplies scale. |

The screenshots are ready for owner artistic review. Detailed interiors and additional worlds lie outside this pass. [Approved terrace concept](../../../concept-art/cold-storage/01-hero.png) · [Approved reverse exterior](../../../concept-art/cold-storage/03-exterior.png)

## Asset and rendering decisions

- Retained the inherited terrain pipeline, lower-detail forest and Cold Storage layout. High adds authored asymmetric relief and denser meshes where the peaks and cliff faces are visible, one instanced evergreen mesh, triplanar mineral detail, and height-dependent fog. The new mesh and textures are generated locally. Standard and Low use the inherited elevation field and single-sample terrain shading.
- Retained native MSAA, ACES tone mapping and local PBR architecture. High uses the existing static shadow path with a 1024² directional map, stronger light at the archive, and a warmer frosted-glass response. The geometry and texture memory costs are broken out in the measurements.
- Screened GLO-30 as a candidate for topographic relief. Its 30 m source grid would need additional authoring at the project’s facility and cirque scale. The code-sculpted ridge profiles preserve the existing surveyed pad placements and directly frame the terrace. No DEM-derived data ships. [Copernicus dataset](https://portal.opentopography.org/datasetMetadata?otCollectionID=OT.032021.4326.1)
- Screened Pine Forest vegetation and ground cover, Mountainside and Boulder 01 scans, and Utility Box 01 for exterior equipment and architectural detail. The conifer silhouettes, snowline, fixed placement envelopes and distant tram scale favored fitted geometry for this pass. The hero angle gives the valley skyline more screen space than any one foreground rock. No imported model, texture or art derivative from this screen ships. Snow 015 and a CC0 tubular ropeway tower were also screened. The snow field uses the surface geometry and material mask to establish accumulation, and the existing tram stays legible as a distant silhouette. Existing CC0 material derivatives keep the original asset register provenance. [Pine Forest](https://polyhaven.com/collections/pine_forest) · [Mountainside](https://polyhaven.com/a/mountainside) · [Boulder 01](https://polyhaven.com/a/boulder_01) · [Utility Box 01](https://polyhaven.com/a/utility_box_01) · [Snow 015](https://ambientcg.com/view?id=Snow015) · [Tubular ropeway tower](https://www.innerscene.com/tools/library/3d-parts/tubular-ropeway-tower-25-m-with-sheave-assemblies-674d5446) · [Poly Haven CC0 terms](https://polyhaven.com/license) · [Asset register](../../ASSET_REGISTER.md)
- Screened screen-space AO, bloom, full volumetric scattering, 4K surface maps and dynamic full-scene shadows as additional passes. The matched views identified silhouette, depth and practical light placement as the larger gains. These effects were evaluated at the design level and were not implemented or timed in isolation.

## Structural and gameplay checks

The outpost and tram and all planted trees use the same triangles the renderer draws as their support surface. Supported slabs and stair stringers extend into the cliff, and the stair no longer renders duplicate coplanar treads. A 0.2 m floor grid across the layout found no terrain protrusions in any preset. The reverse exterior and staircase views check clear sightlines, the piers, and headroom from normal player positions. Automated traversal exercises both stair directions, the cliff boundary, railings, the bench, inspection, photography, persistence and world transitions. Collision uses the existing floor, ceiling and obstacle data.

## Native Intel compatibility measurements

Performance was sampled on an Intel Core i5-4210U and Intel HD Graphics 4400 using native ANGLE OpenGL on Chrome 157 at a 1280 × 720 viewport with the reduced-motion preference enabled. Low’s sample repeats terrace and stair walking for five minutes. Standard and High are ten-second stationary terrace samples. The frame times are presentation intervals. Loading records navigation and entry through the first diagnostics update. Transfer bytes cover observed local encoded resources delivered via production preview; GPU bytes estimate tracked WebGL buffers, mip levels, textures and explicit renderbuffers, excluding browser compositor and driver allocations. [Raw measurements](benchmark.json)

| Preset / run | Frames | Median / p95 / p99 | Draw calls / triangles | Geometries / textures | Buffers / textures and targets | Local transfer | Navigation / first play diagnostics |
| --- | ---: | --- | --- | --- | --- | ---: | --- |
| Low · 300.0 s | 17,980 | 16.7 / 16.7 / 16.8 ms | 21 / 25,936 | 21 / 7 | 1.11 / 13.50 MiB | 822 kB | 223 / 817 ms |
| Standard · 10.0 s | 437 | 16.7 / 33.4 / 33.4 ms | 21 / 47,192 | 21 / 15 | 1.67 / 19.17 MiB | 1,997 kB | 257 / 2,873 ms |
| High · 10.0 s | 395 | 33.2 / 33.4 / 33.4 ms | 19 / 307,064 | 19 / 17 | 5.78 / 27.42 MiB | 1,997 kB | 241 / 2,735 ms |

Low completed 18 terrace and stair laps. The sustained sample recorded nine intervals above 33.34 ms. The table reports the hero view counters at the start and end of that moving sample. Higher local transfer at Standard and High comes from the existing PBR maps. High generates its additional terrain and conifers locally.

Three ten-second High samples used the same terrace pose to test the terrain effects individually. The complete scene measured 33.3 / 33.4 / 33.4 ms median / p95 / p99. Single-projection texturing measured 33.3 / 33.4 / 50.0 ms. Distance-only fog measured 33.3 / 33.4 / 49.9 ms. Draw calls and triangles were identical. These short presentation samples resolve no p95 difference for either shader change. High retains both for less texture stretching on steep faces and better separation of the valley floor from the peaks. [Complete](effects/complete/benchmark.json) · [Single projection](effects/single-projection/benchmark.json) · [Distance-only fog](effects/distance-fog/benchmark.json)

The committed M10A.1 Intel summary reported Low 31,016 triangles and 16.7 ms p95, Standard 56,304 triangles and 16.8 ms p95, and High 60,224 triangles and 33.3 ms p95. Its view and method differ from the independent matched benchmark here. A fresh eight-second check of `45c0d3e` measured 31,176 / 56,464 / 60,384 triangles and 16.8 / 33.4 / 33.4 ms p95 for Low / Standard / High. The same harness saw 21 calls in each baseline preset, compared with 220 in the historical table. [Historical measurements](../milestone-10a.1/benchmark.json) · [Fresh baseline JSON](baseline-45c0d3e/benchmark.json) · [Production build fingerprints](build-fingerprints.json)

## Regression and transition stability

TypeScript, 87 Vitest tests and the Vite production build passed. On Chrome with native ANGLE OpenGL, 22 production-preview Playwright tests passed across all three worlds. The opt-in Receiver ↔ Memory Tide telemetry capture and development-only letter preview were skipped. The production suite checked that the private letter stayed out of the build.

The Cold Storage walkthrough passed a separate High run. Ten Memory Tide ↔ Cold Storage round trips per preset held the same settled allocation counts across every cycle. The timings measure threshold input to first destination diagnostics. Transition counts use the arrival spawns. The frame-pacing table uses the terrace.

| Preset | Cold Storage geometries / textures | Memory Tide geometries / textures | Into Cold Storage | Into Memory Tide |
| --- | --- | --- | --- | --- |
| Low | 20 / 7 | 17 / 6 | 734–1,182 ms | 745–1,133 ms |
| High | 18 / 17 | 17 / 14 | 1,160–1,489 ms | 817–933 ms |

[Low transition JSON](transition-cycles-low.json) · [High transition JSON](transition-cycles-high.json)

## HP Omen

High targets 1080p at 60 FPS on the Omen. The target remains pending testing on the NVIDIA adapter. The private package includes a Windows localhost launcher. The production payload was verified on Ubuntu, and the launcher still needs a Windows smoke test on the Omen. It contains only production assets and the benchmark helper. [Launch and benchmark procedure](../../OMEN_PLAYTEST.md)

## Reproduce the evidence

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 4183
# In a second terminal
node scripts/cold-storage/capture.mjs http://127.0.0.1:4183 /tmp/cold-storage-captures
node scripts/cold-storage/capture.mjs http://127.0.0.1:4183 /tmp/cold-storage-benchmark --benchmark
```

The runner uses the production player’s actual gameplay camera and ordinary photo and bench actions. It positions the standing camera at repeatable, walkable points. Use `--baseline` for the four matched views from a separate `45c0d3e` preview.
