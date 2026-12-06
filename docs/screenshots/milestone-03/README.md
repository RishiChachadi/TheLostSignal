# Receiver cinematic rendering

The paired PNGs were captured at the same camera poses in Chrome 157. The first four poses match Milestone 02. Low-quality pairs use 1200 × 750 CSS pixels and a 1020 × 637 framebuffer on Intel HD Graphics 4400. The extra title camera shows the selected opening composition with the interface hidden.

| View | Milestone 02 | Milestone 03 |
| --- | --- | --- |
| Workstation | [Before](baseline/workstation.png) | [After](final/workstation.png) |
| Cosmic vista | [Before](baseline/vista.png) | [After](final/vista.png) |
| Entrance | [Before](baseline/entrance.png) | [After](final/entrance.png) |
| Exit and archive | [Before](baseline/exit.png) | [After](final/exit.png) |
| Receiver close-up | [Before](baseline/receiver.png) | [After](final/receiver.png) |
| Planet | [Before](baseline/planet.png) | [After](final/planet.png) |
| Warm workstation | [Before](baseline/warm.png) | [After](final/warm.png) |
| Entrance-to-vista | [Before](baseline/threshold.png) | [After](final/threshold.png) |

[Selected title view on Low](final/hero.png) · [Medium](final/hero-medium.png) · [High](final/hero-high.png)

## Visual passes

1. **Materials and contact shadows.** The first review showed that repeating the walls’ board grain across the floor made it look ribbed. A separate aggregate map kept the paving readable. The softened trace restored continuity on the CRT at the workstation camera distance. The contact batch adds depth beneath the receiver, the small desktop objects, and the cabinet. [Workstation](materials/workstation.png) · [Receiver](materials/receiver.png) · [Archive](materials/exit.png)
2. **Lighting, atmosphere, and planet.** The brighter cold aperture and muted fog separated near columns from the far frames. The original wide, even ring bands gave way to finer gaps, irregular opacity, and shadows on the planet and ring plane. The Medium experiment kept haze cards behind the stair, where they soften selected layers without washing out the platform. [Low vista](atmosphere/vista.png) · [Low planet](atmosphere/planet.png) · [Medium threshold](atmosphere/threshold-medium.png)
3. **Composition and consistency.** The title view puts the lamp and console into the same frame as the planet and stair. Lightwell color is baked onto the floor and structural vertices. High’s cached lamp shadow gives the mug, notebook, and chassis directional shadows. Low keeps the softer contacts. [Low workstation](final/workstation.png) · [High workstation](final/workstation-high.png)

## Graphics profiles

| Profile | Resolution cap | Rendering |
| --- | ---: | --- |
| Low | 0.85 DPR | Lambert concrete, baked contacts, and distance fog |
| Medium | 1.00 DPR | Near concrete normal and specular maps plus two distant haze cards |
| High | 1.40 DPR | Denser contacts and a cached 512 × 512 desk-lamp PCF shadow |

All profiles also respect the device DPR and the 1.85 million pixel buffer budget. The same movement, collision, interaction and camera systems run in each profile.

## Comparison with the hero reference

The [approved hero image](../../../concept-art/02-hero-view.png) places a stronger white light high behind the staircase and gives the concrete heavier chips, stains, and edge damage. The playable scene has cleaner casting, softer air and a darker underside to the soffit. The full-width parapet and the continuous stair preserve the existing proportions and navigable edge. The planet uses a stylized banded atmosphere. The shafts are fixed soft gradients, and Low contact shadows are authored approximations.

## Performance

Chrome 157 used ANGLE OpenGL and Mesa Intel HD Graphics 4400 on the Core i5-4210U laptop. Stationary timings are 48 render callback intervals after 20 warm-up frames. Draw calls and triangles are renderer submissions, including whole batches that pass frustum culling. Short-run tail times vary with scheduling and laptop load.

| Fixed Low view | Median / p95 ms before | Median / p95 ms final | Draw calls final | Triangles final |
| --- | ---: | ---: | ---: | ---: |
| Workstation | 17.6 / 29.1 | 16.7 / 18.9 | 16 | 27,694 |
| Cosmic vista | 16.8 / 25.4 | 16.7 / 19.2 | 20 | 32,398 |
| Entrance | 17.3 / 31.4 | 16.7 / 22.3 | 17 | 29,220 |
| Exit | 16.7 / 31.7 | 16.7 / 18.1 | 11 | 24,140 |
| Receiver | 16.9 / 23.5 | 16.6 / 20.6 | 14 | 24,518 |
| Planet | 17.0 / 26.5 | 16.7 / 21.7 | 15 | 29,668 |
| Warm workstation | 16.9 / 31.8 | 17.4 / 30.6 | 14 | 24,518 |
| Entrance-to-vista | 16.6 / 31.6 | 16.3 / 27.5 | 20 | 32,398 |

| Stage and profile | Workstation median / p95 ms | Vista or title view median / p95 ms |
| --- | ---: | ---: |
| Material and contact pass, Low | 17.4 / 25.7 | 18.8 / 29.6 (vista) |
| Light and planet pass, Low | 16.7 / 22.9 | 17.1 / 36.4 (vista) |
| Final, Low at 1020 × 637 | 16.7 / 18.9 | 16.4 / 35.3 (title) |
| Final, Medium at 1200 × 750 | 19.0 / 50.8 | 18.5 / 28.4 (title) |
| Final, High at 1680 × 1050 | 19.3 / 35.4 | 20.3 / 40.7 (title) |

The material pass added four draws in the fixed workstation and vista views. The procedural CRT replaced several hundred triangles. Lighting and the new ring shader kept the Low draw counts constant from the material pass. The two Medium haze cards add up to two draws. High reuses its lamp shadow map after the initial render.

### Sustained Low traversal

The 180.0-second route ran at 1020 × 637 on the same Intel GPU. The player completed nine laps and covered 463 m through the entrance, desk, observation bay, cabinet and exit. The sample contains 10,663 render intervals, averaging 59.2 frames per second. The median was 16.7 ms and p95 was 19.8 ms. Peak submissions were 21 draw calls and 33,574 triangles.

There were 44 intervals longer than 33.3 ms, with a maximum of 126.5 ms. Per-minute p95 fell from 23.9 to 19.5 to 17.1 ms. There was no progressive slowdown in this sample. The route was scripted in headless Chrome through the gameplay movement solver. Longer thermally saturated runs and physical input sessions remain unmeasured.

[Native baseline](baseline/measurements-native.json) · [Material pass](materials/measurements-native.json) · [Atmosphere pass](atmosphere/measurements-native.json) · [Final Low and traversal](final/measurements-native.json) · [Final Medium](final/measurements-native-medium.json) · [Final High](final/measurements-native-high.json)

## Reproduce

From the project root with dependencies and Chrome installed, run the capture tool. The `RECEIVER_QUALITY` variable accepts `low`, `medium`, or `high`. The traversal follows a fixed route using the gameplay collision solver.

```sh
PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 node scripts/receiver-capture/capture.mjs final workstation vista entrance exit receiver planet warm threshold hero
PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 RECEIVER_METRICS_ONLY=1 node scripts/receiver-capture/capture.mjs final traversal
```

The capture page is a development entry kept outside the production game. [Camera poses](../../../scripts/receiver-capture/capture.tsx) · [Traversal route](../../../scripts/receiver-capture/traversal.ts)
