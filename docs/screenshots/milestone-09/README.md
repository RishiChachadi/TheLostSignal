# Milestone 09 Visual Showcase & Hardware Verification (`Memory Tide`)

All captures and performance traces in this directory were recorded on Chrome (`157.0.8103.78`) running **ANGLE / Mesa Intel(R) HD Graphics 4400 (HSW GT2), OpenGL ES 3.2** against the Vite production preview build.

## Visual Reference Alignment

| Shot | Composition & Verified Behaviour |
| --- | --- |
| [hero.png](hero.png) | Primary courtyard composition matching `concept-art/memory-tide/01-hero.png`: north terrace balustrade, folded paper boat floating beside the NW water step, stepped ghats, irregular crossing stones, 2-storey pavilion, dusk mist, and distant arched viaduct piers |
| [reverse.png](reverse.png) | North-facing architectural symmetry matching `concept-art/memory-tide/02-reverse.png`: 2-storey pavilion facade, 2F balustrade gallery, interior 1F→2F stairs, north colonnade, and cyan Receiver return portal |
| [pavilion.png](pavilion.png) · [pillar.png](pillar.png) · [frieze-roof.png](frieze-roof.png) | Modular carved sandstone architectural kit (`01` fluted fluted columns & bracket capitals, `02` carved horizontal friezes, `03` sloped chhajja eaves & scalloped *kangura* merlons, `05` turned balustrades, `09` pavilion) |
| [terraces.png](terraces.png) | Continuous zero-jump multi-elevation terrace rhythm (`1.44 m -> 1.08 m -> 0.72 m -> 0.00 m`) |
| [water-reflection.png](water-reflection.png) · [submerged-paving.png](submerged-paving.png) | Planar reflection (`512 px` Medium / `896 px` High / `256 px` Low half-rate), Schlick Fresnel response, Beer-Lambert depth absorption, and visible `0.00 m` submerged flagstones |
| [paper-boat.png](paper-boat.png) · [player-ripples.png](player-ripples.png) | Interactive folded paper boat (`boat-released`) emitting wake ripples and live player footstep water rings |
| [gathering-area.png](gathering-area.png) | East shaded colonnade memory alcove (`Gathering Bench`, warm brass lantern, cooling chai cups, handwritten scrap) |
| [departure.png](departure.png) · [return-portal.png](return-portal.png) | South `Cold Storage Threshold` exit preview with open horizon arches, and North `Return to The Receiver` threshold archway |
| [photo-mode.png](photo-mode.png) · [mobile.png](mobile.png) | Memory Tide Photography Mode (`KeyP`) viewfinder and `390 × 844` mobile HUD with narrowed non-overlapping diagnostics |
| [comparison-low.png](comparison-low.png) · [comparison-medium.png](comparison-medium.png) · [comparison-high.png](comparison-high.png) | Side-by-side Low (`33.2k` tris, `816 × 510`, `256 px` reflection), Medium (`76.0k` tris, `960 × 600`, `512 px`), and High (`76.0k` tris, `1344 × 840`, shadows + `896 px`) presets |

## Intel HD Graphics 4400 Benchmark Summary

### Memory Tide (`tests/memory-tide-benchmark.spec.ts`)

| Preset | Duration / Frames | Median Frame | p95 | p99 | Calls / Tris | GPU Geom / Tex | Long Tasks | Transfer / Decoded Tex | Report |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| **Low** (sustained 5.7m, 6 laps) | `341,606 ms` · `20,470` | `16.7 ms` | `16.7 ms` | `16.8 ms` | `12–13` / `33,244–33,260` | `15` / `6` | `0` | `375,542 B` / `20,666 B` (`3`) | [benchmark-low.json](benchmark-low.json) |
| **Medium** (`standard`, full walkthrough) | `107,750 ms` · `5,974` | `16.7 ms` | `16.8 ms` | `33.4 ms` | `12–14` / `75,988–76,016` | `15` / `12` | `0` | `856,920 B` / `500,250 B` (`9`) | [benchmark-medium.json](benchmark-medium.json) |
| **High** (`shadows + 896 px refl`) | `88,535 ms` · `3,439` | `33.3 ms` | `33.4 ms` | `33.4 ms` | `12–13` / `75,988–76,004` | `15` / `14` | `0` | `856,926 B` / `500,250 B` (`9`) | [benchmark-high.json](benchmark-high.json) |

### World 00 (*The Receiver*) Regression & 10-Cycle Transitions

- **10 Consecutive `Receiver ↔ Memory Tide` Cycles (`transition-cycles.json`)**: `20` transitions completed cleanly (`~497–613 ms` to Memory Tide, `~1,687–1,817 ms` to Receiver); GPU allocations held strictly flat at **`14 geometries / 6 textures`** (Memory Tide) and **`40 geometries / 13 textures`** (Receiver) across cycles 2..10, with `21` created and `20` closed `AudioContext` instances (1 active graph at exit). [transition-cycles.json](transition-cycles.json)
- **World 00 Preservation (`receiver-regression/`)**: Native Intel HD Graphics 4400 Receiver benchmarks remained regression-free (`Low` `16.7 ms` median / `16.8 ms` p99 over `60s`; `Medium` `16.7 ms` median / `16.8 ms` p99 / `0` >50 ms frames; `High` `16.7 ms` median / `33.4 ms` p95). [receiver-regression/low.json](receiver-regression/low.json) · [medium.json](receiver-regression/medium.json) · [high.json](receiver-regression/high.json)
