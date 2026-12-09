# Milestone 09.1 Visual Showcase, Reliability Audit & Hardware Verification

All captures and measurements in this directory were recorded on Chrome (`157.0.8103.78`) running **ANGLE / Mesa Intel(R) HD Graphics 4400 (HSW GT2), OpenGL ES 3.2** against the Vite production preview build (plus multi-cycle verification on Vite dev `127.0.0.1:5173`), starting from M09 baseline commit `489a43f`.

## Visual Upgrades vs. Milestone 09

| Shot | M09.1 Refinement & Verified Outcome |
| --- | --- |
| [hero.png](hero.png) · [terraces.png](terraces.png) | Non-uniform eroded sandstone courses, FBM twilight sky clouds + horizon haze, capillary waterline darkening, contact-shadow pads beneath column plinths, and calmer mirror basin reflection readability |
| [pillar.png](pillar.png) · [frieze-roof.png](frieze-roof.png) · [pavilion.png](pavilion.png) | Sculpted `LatheGeometry` *kumbha* pillar bases, carved dado ribs, lotus echinus bells, two-tier *madal* bracket capitals, higher-relief ornament friezes, and beveled scalloped *kangura* merlons |
| [water-reflection.png](water-reflection.png) · [submerged-paving.png](submerged-paving.png) | Restrained reflection UV warp (`0.0055` micro-wave slope), visible submerged flagstones (`0.00 m`), and `22` waterline sedge tufts along basin steps |
| [paper-boat.png](paper-boat.png) · [player-ripples.png](player-ripples.png) | Live boat wakes and footstep rings over calmer water without obscuring submerged tile seams |
| [gathering-area.png](gathering-area.png) | East shaded colonnade storytelling vignette: clay teapot, brass saucer with unmatched *kulhads*, folded paper note & notebook, brass lantern, stone cairn, and weathered chalk slate |
| [return-portal.png](return-portal.png) · [departure.png](departure.png) | Recessed dark brutalist concrete return vestibule (`portal-receiver`) and frost-veined iron-grate Cold Storage threshold (`portal-cold-storage`), eliminating flat black panels |
| [reverse.png](reverse.png) · [photo-mode.png](photo-mode.png) · [mobile.png](mobile.png) | North-facing pavilion symmetry, unobtrusive Photography Mode (`KeyP`), and narrowed `390 × 844` mobile `.debug` overlay cleanly clearing both `[Photo]` and `[Pause]` |
| [comparison-low.png](comparison-low.png) · [comparison-medium.png](comparison-medium.png) · [comparison-high.png](comparison-high.png) | Matched quality tiers: Low (`41.7k` tris, `256 px` half-rate reflection), Medium (`113.4k` tris, `512 px`), High (`113.4k` tris, `896 px` + shadows) |

## Intel HD Graphics 4400 Benchmark Comparison (`M09` vs. `M09.1`)

| Preset | Build | Duration / Frames | Median Frame | p95 | p99 | Calls / Tris | GPU Geom / Tex | Long Tasks | Report |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| **Low** (sustained endurance) | M09 (`489a43f`) | `341.6 s` · `20,470` | `16.7 ms` | `16.7 ms` | `16.8 ms` | `12–13` / `33.2k` | `15` / `6` | `0` | [M09 Low](../milestone-09/benchmark-low.json) |
| **Low** (sustained 5.6m, 6 laps) | **M09.1** | `333.4 s` · `19,981` | **`16.7 ms`** | **`16.7 ms`** | **`16.8 ms`** | `14–15` / `41.7k` | `17` / `6` | **`0`** | [benchmark-low.json](benchmark-low.json) |
| **Medium** (`standard`) | M09 (`489a43f`) | `107.8 s` · `5,974` | `16.7 ms` | `16.8 ms` | `33.4 ms` | `12–14` / `76.0k` | `15` / `12` | `0` | [M09 Medium](../milestone-09/benchmark-medium.json) |
| **Medium** (`standard`) | **M09.1** | `105.3 s` · `5,557` | **`16.7 ms`** | `33.3 ms` | **`33.4 ms`** | `14–16` / `113.4k` | `17` / `12` | **`0`** | [benchmark-medium.json](benchmark-medium.json) |
| **High** (shadows + `896 px`) | M09 (`489a43f`) | `88.5 s` · `3,439` | `33.3 ms` | `33.4 ms` | `33.4 ms` | `12–13` / `76.0k` | `15` / `14` | `0` | [M09 High](../milestone-09/benchmark-high.json) |
| **High** (shadows + `896 px`) | **M09.1** | `85.8 s` · `2,855` | **`33.3 ms`** | **`33.4 ms`** | `50.0 ms` | `14–15` / `113.4k` | `17` / `14` | **`0`** | [benchmark-high.json](benchmark-high.json) |

## Transition Cycles & Dev Reliability Findings

- **10 Consecutive `Receiver ↔ Memory Tide` Cycles (`transition-cycles.json`)**: Completed all `20` transitions cleanly (`594–1,268 ms` to Memory Tide, `1,615–1,789 ms` to Receiver); tracked GPU counts held completely flat across cycles 2–10 (`memory-tide: 16 geometries / 6 textures`, `receiver: 40 geometries / 13 textures`) with `21` created and `20` closed `AudioContext` instances (`0` console warnings/errors). [transition-cycles.json](transition-cycles.json)
- **Dev Transition Investigation (`127.0.0.1:5173`)**: Automated repeated walk-through crossings (`low`, `standard`, `high`) rendered cleanly with `0` console/page errors; the previously reported manual "water and sky only" glitch did not directly reproduce against the current build, though four lifecycle hazards (`InstancedMesh` bounding spheres/culling, unguarded `WaterBasin` GL state, un-cached `1×1` placeholder textures, and post-paint camera/shadow sync + `SkyDome` `renderOrder`) were identified and fixed.
