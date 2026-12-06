# Receiver before and after

The baseline screenshots were captured from Milestone 01.1 before geometry work began. The final screenshots use the same eye position, aim point, 58° vertical field of view, viewport and Low setting. Click a screenshot for the full-size PNG.

| View | Milestone 01.1 | Milestone 02 |
| --- | --- | --- |
| Workstation | [![Baseline workstation](baseline/workstation.png)](baseline/workstation.png) | [![Final workstation](final/workstation.png)](final/workstation.png) |
| Cosmic vista | [![Baseline vista](baseline/vista.png)](baseline/vista.png) | [![Final vista](final/vista.png)](final/vista.png) |
| Entrance | [![Baseline entrance](baseline/entrance.png)](baseline/entrance.png) | [![Final entrance](final/entrance.png)](final/entrance.png) |
| Sealed exit and archive | [![Baseline exit](baseline/exit.png)](baseline/exit.png) | [![Final exit](final/exit.png)](final/exit.png) |

## Visual review

- **Workstation.** Chamfered wood, inset cabinetry, articulated lamp arms, a recessed CRT, and physical dials replace the flat shapes. The notebook, electronic parts, and headphones make the desk look used. The desk stays parallel to the west wall to retain its playable clearance.
- **Vista.** Near piers frame the planet and sit in front of angled suspended structures and distant monoliths. The curved concrete treads read as one flight across the chasm. The spiral uses a clean continuous form. The hero reference shows an irregular landing and more deeply chipped concrete.
- **Entrance.** The ceiling fitting, cast joints, and framed corridor mouth mark the turn into the station. The floor plan keeps the approach tight and places the exit and cabinet beyond the internal partition.
- **Exit.** The inset door, separated amber strips, drawer pulls, and file tabs bring the reverse view’s arrangement into the existing layout. The floor and exterior cables end in service covers and pier mounts. Contact shadows remain simplified, and the planet and rings are stylized.

## Measurements

Chrome 157 on the Intel Core i5-4210U laptop with Mesa Intel HD Graphics 4400 through ANGLE OpenGL. Both builds ran at 1200 × 750 CSS pixels, Low quality and 0.85 DPR. The draw-call and triangle counts are renderer submissions and include whole batches that pass culling. The timing columns use 48 intervals between render callbacks after 20 warm-up draws. They describe short stationary views under headless browser pacing.

| View | Draw calls before → after | Triangles before → after | Median ms before → after | 95th-percentile ms before → after |
| --- | ---: | ---: | ---: | ---: |
| Workstation | 20 → 12 | 19,360 → 28,112 | 16.8 → 16.7 | 22.5 → 17.5 |
| Cosmic vista | 20 → 16 | 19,360 → 32,816 | 16.6 → 16.7 | 17.5 → 21.7 |
| Entrance | 7 → 14 | 14,464 → 29,584 | 16.7 → 16.7 | 17.1 → 17.8 |
| Exit | 7 → 9 | 14,464 → 24,588 | 16.7 → 16.7 | 17.2 → 17.0 |

The original before images used SwiftShader. The native before timings came from a temporary archive of commit `f770066` with the same capture script and camera settings. The final images and after timings used the Intel renderer. Headful traversal and longer thermal runs remain unmeasured. [Original software capture data](baseline/measurements.json) · [Native baseline data](baseline/measurements-native.json) · [Native final data](final/measurements-native.json)

## Reproduce

From the project root with dependencies installed and Google Chrome available, run the capture script. It builds the separate QA page, serves it on loopback, and writes the images and native renderer measurements into `final/`.

```sh
PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 node scripts/receiver-capture/capture.mjs final
```

The [capture source](../../../scripts/receiver-capture/capture.tsx) defines the four camera poses. Use `RECEIVER_METRICS_ONLY=1` to collect timings without writing screenshots. For the baseline timings, run the same script from the Milestone 01.1 source with the capture directory copied in and pass `baseline` as the destination.
