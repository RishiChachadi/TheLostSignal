# M12.2 · The Laws of Reality

This is a development preview. Run `npm run dev`, then open `/?preview=singularity` on the local Vite server. The normal journey and its saves remain separate. The east door to Event Horizon Walk stays closed.

## Owner review

1. Enable ambience if desired. Enter, walk out of the passage and around the right side of the freestanding screen. The experiments are on the left as you face the panorama. Start with the door nearest the black hole.
2. Aim at each sloping desk within two metres. Use E or touch Inspect. Try Quick demo, Pause, Reset and Step away. Escape dismisses an instrument before the exploration menu. R while walking recovers the arrival.
3. At **Relativity**, select 0.8c. For each ten reference seconds the moving clock should earn six. Switch to Gravity at 2 rₛ and compare the new rate with 0.7071. Only the clocks model time dilation.
4. At **Quantum**, compare one and two slits. Change wavelength or pitch. Increase path distinguishability to fill the dark gaps. Switch to Detections to accumulate individual hits. Adjusting the optics starts a fresh plate.
5. At **Chaos**, choose Identical and watch the aligned tip distance. Run Quick demo, then slow both assemblies to quarter speed. Look for different futures despite similar energies.
6. Inspect an anomalous record at each desk. For Chaos, wait for at least 0.1 m of tip separation. Check the Archive after a reload. The simulated values and fictional records remain separate.

[Continuous gameplay with original audio](laws-of-reality.webm) · [Archive after reload](archive.png) · [Science, assumptions and references](../../SCIENTIFIC_EXPERIMENTS.md) · [Engineering procedure](../../TECHNICAL_PLAN.md#m122--scientific-instruments)

## Gameplay plates

These are actual WebGL frames. The still driver places the player at repeatable positions at normal eye height and looks at a target. It uses the game's photography action for unobstructed frames and Chrome screenshots for the desk panels. The video and connected measurements move through the level using the normal input and collision path. Only the isolated sky plates use the dedicated celestial stage.

| View | Relativity | Quantum | Chaos |
| --- | --- | --- | --- |
| Existing doorway | [01](relativity-entrance.png) | [02](quantum-entrance.png) | [03](chaos-entrance.png) |
| Arrival | [Clocks](relativity-arrival.png) | [Optical hall](quantum-arrival.png) | [Suspension](chaos-arrival.png) |
| Hero | [North window](relativity-hero.png) | [Fringes](quantum-hero.png) | [Twin drums](chaos-hero.png) |
| Apparatus | [Clock](relativity-apparatus.png) | [Slits](quantum-apparatus.png) | [Joint and mass](chaos-apparatus.png) |
| Console | [Time](relativity-console.png) | [Plate](quantum-console.png) | [Energy](chaos-console.png) |
| Active chamber | [Comparison](relativity-running.png) | [Exposure](quantum-running.png) | [Motion](chaos-running.png) |
| Active close-up | [Orrery](relativity-detail.png) | [Detector](quantum-detail.png) | [Cyan trail](chaos-detail.png) |
| Active readout | [Seconds](relativity-readout.png) | [Hits](quantum-readout.png) | [Distance](chaos-readout.png) |
| Live controls | [Speed](relativity-live.png) | [Sampling](quantum-live.png) | [Slow motion](chaos-live.png) |
| Results | [0.99c](relativity-demo.png) · [Gravity](relativity-gravity.png) | [Intensity](quantum-intensity.png) · [Hits](quantum-demo.png) | [Quick demo](chaos-demo.png) · [Matching](chaos-agreement.png) · [Diverged](chaos-divergence.png) |
| Fictional records | [Pre-start time](relativity-anomaly.png) | [Off-plate hit](quantum-anomaly.png) | [Duplicate trace](chaos-anomaly.png) |
| Low | [Clocks](relativity-low.png) | [Bench](quantum-low.png) | [Pendulums](chaos-low.png) |
| Standard | [Clocks](relativity-standard.png) | [Bench](quantum-standard.png) | [Pendulums](chaos-standard.png) |
| High | [Clocks](relativity-high.png) | [Bench](quantum-high.png) | [Pendulums](chaos-high.png) |

### Visual review

The [clock concept](../../../concept-art/singularity/02-relativity.png) places the desk off axis and the orrery against a luminous panorama. In the playable chamber, the entrance view separates the desk from the table and the straight view frames the shadow between the clocks. The larger clock faces and sampled digital labels help compare the two instruments. At the desk the control plate covers part of the table.

The [optics concept](../../../concept-art/singularity/03-quantum.png) has a longer open bench and brighter glazing. The narrower built room gives the violet plate most of the view. The mounts, two illuminated slits and silver source read most clearly from the side. The [pendulum concept](../../../concept-art/singularity/04-chaos.png) overlaps both trails in a single cylinder. Separate drums give the moving links clearance and let the visitor compare paths relative to their pivots. Both west-facing rooms show stars instead of another copy of the black hole.

The connecting arches and dial reliefs share materials with the observatory. The artwork has more detailed reflected light, continuous mezzanines and softer cast shadows. In the preview, surface gradients, floor contact pools and luminous insets provide most of that contrast. Fine divisions and rails can still shimmer on Low. The floor uses filtered mipmaps and the trails use a feathered ribbon shader. No extra full-screen antialiasing pass is enabled. Artistic acceptance remains with the owner.

### Celestial extent

The former angular rejection cut across the direct emission before the radial mask reached zero. The revised cone follows distance and covers the entire lens remap. The fixed shadow and apparent scale remain. See the [technical explanation](../../BLACK_HOLE_RENDERING.md#m122-disk-extent). This is a visual approximation.

| Close-up | M12.1A High | Low | Standard | High |
| --- | --- | --- | --- | --- |
| Natural | [Before](before-natural.png) | [Low](disk-low-natural.png) | [Standard](disk-standard-natural.png) | [High](disk-high-natural.png) |
| Diagnostic | [Before](before-diagnostic.png) | [Low](disk-low-diagnostic.png) | [Standard](disk-standard-diagnostic.png) | [High](disk-high-diagnostic.png) |

## Intel HD Graphics 4400

[Raw active measurements](labs-native.json) · [Fresh M12.1A baseline](baseline-native.json) · [Earlier sustained M12.1A review](../milestone-12.1a/README.md#native-intel-comparison)

Chrome 157.0.8103.78 ran headless with native WebGL 2 on the Ubuntu 26.04.1 development laptop, Core i5-4210U, approximately 8 GB RAM. Chrome reported ANGLE with Mesa Intel HD Graphics 4400 (HSW GT2), OpenGL ES 3.2. AC was connected and the CPU governor reported schedutil during review. The driver used device scale 1. Low and Standard used a 1280 × 720 viewport. High used 1920 × 1080. The High result is a compatibility observation only. No Omen or RTX 5060 test was performed.

Each row represents a separate requestAnimationFrame sample with sound enabled and recording disabled. Percentiles use sorted intervals. FPS uses interval count divided by actual elapsed time. These measurements include scheduling, input and composition. They do not measure GPU time alone.

| Preset | Drawing buffer | Activity | Seconds | FPS | p50 ms | p95 ms | p99 ms |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| Low | 1088 × 612 | Walkthrough | 68.65 | 59.54 | 16.7 | 16.8 | 16.8 |
| Low | 1088 × 612 | Relativity | 84.01 | 59.85 | 16.7 | 16.7 | 16.8 |
| Low | 1088 × 612 | Quantum | 84.01 | 58.82 | 16.7 | 16.8 | 33.3 |
| Low | 1088 × 612 | Chaos | 84.01 | 59.95 | 16.7 | 16.7 | 16.8 |
| Standard | 1280 × 720 | Walkthrough | 68.99 | 57.04 | 16.7 | 16.8 | 33.4 |
| Standard | 1280 × 720 | Relativity | 30.01 | 57.51 | 16.7 | 16.8 | 33.4 |
| Standard | 1280 × 720 | Quantum | 30.02 | 54.10 | 16.7 | 33.3 | 33.4 |
| Standard | 1280 × 720 | Chaos | 30.01 | 58.81 | 16.7 | 16.8 | 33.3 |
| High | 1920 × 1080 | Walkthrough | 70.33 | 30.38 | 33.3 | 50 | 66.7 |
| High | 1920 × 1080 | Relativity | 30.01 | 32.06 | 33.3 | 50.1 | 66.7 |
| High | 1920 × 1080 | Quantum | 30.0 | 28.90 | 33.3 | 50.1 | 66.7 |
| High | 1920 × 1080 | Chaos | 30.03 | 30.40 | 33.3 | 50 | 50.1 |

Each walk starts in the sheltered corridor, reveals the panorama, enters every lab, operates the console and returns to the hall. The separate desk samples run clocks and pendulums at 4× with trails on, and the detector at 5,000 hits/s with repeated resets before saturation. The raw before and after entries include simulation progress. The camera stays at the active desk for those intervals.

The historical Low reference averaged 59.91 FPS over 300 seconds. A shorter pre-change check measured 59.91 / 55.17 / 30.99 FPS on Low / Standard / High. That comparison used the observatory route without laboratories. The connected Low walk was 0.37 FPS below the historical reference. The walk and all three Low desk samples exceeded the 50 FPS average target. The difference between routes cannot be attributed solely to the added geometry.

### Draw and resource checks

The panorama and exit snapshots use nine draws. A room uses 16 draws in Relativity, 12 in Quantum and 21 in Chaos when both trails are visible. Triangle counts below use the actual panorama and end-of-sample snapshots. Chaos grows as its rings fill.

| Preset | Panorama triangles | Relativity | Quantum | Chaos | Three geometries / textures | GL buffers / textures / programs / framebuffers |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| Low | 63,452 | 30,512 | 19,994 | 28,984 | 50 / 16 | 224 / 20 / 13 / 3 |
| Standard | 73,883 | 41,360 | 25,818 | 38,584 | 50 / 17 | 224 / 21 / 13 / 3 |
| High | 87,262 | 52,208 | 31,642 | 48,184 | 50 / 17 | 224 / 21 / 13 / 3 |

Three further circuits per preset used the repeatable hero positions. The resource counts at the end of each circuit stayed constant. After each canvas unload, live tracker counts for buffers, textures, programs and framebuffers were all zero. The tracker observes WebGL creation, deletion and context loss. It does not measure driver-resident bytes. The benchmark log contains no collected page or console errors.

## Validation and retries

- The initial uninterrupted baseline at 66e8fdf used the earlier review driver. The before images are the matched M12.1A diagnostic and natural close-ups. The first permission review for new disk captures timed out. Its retry completed with both views on all three presets.
- The first full laboratory capture ended with signal 15 partway through Chaos. The complete Relativity and Quantum images were preserved. The Chaos-only retry completed. A supplemental active run captured 12 views plus the Archive after reload. The driver verified forward progress during all nine photographs of running rooms, details and readouts. One active comparison shows 3.25 s and 1.95 s at 0.8c, in agreement with a 0.6 rate.
- The original benchmark was interrupted before a preset report was written. The revised driver saves each completed segment atomically. After Low finished, a second process ended with signal 15 during the Standard walk. Its cause was undetermined. The resume run retained Low unchanged, repeated the incomplete Standard walk and completed Standard and High. A comparison with the saved Low JSON confirmed that the Low results were unchanged.
- A new exposure regression reproduced 99 hits instead of 100 after one second at 144 Hz. The fix retains the signed fractional residual and accepts whole hits within one billionth of a hit. All 20 rate and frame-frequency combinations then passed. Low timings precede this boundary correction. They measure the same active 5,000-hit/s workload with the same bounded buffers and reset schedule. Standard, High and the supplemental active plates include the correction.
- An early integration typecheck flagged an unused audio variable. The optical status now affects the hum during detection. The subsequent typecheck passed.
- The original preview suite passed eight cases. The production-only URL case skipped on the development server and passed in the production suite. All eleven selected production cases passed with one browser worker. They cover pointer lock and resize, settings, corridor strafing, touch, fallback, legacy migration, distribution checks, continuous and explicit transitions across the four production worlds, and preview URL exclusion. Long-form campaigns and unrelated opt-in production benchmarks were outside this smoke selection.
- Final verification passed TypeScript, 147 Vitest cases in 23 files and the production Vite build. All 46 distribution files matched the smoke-tested build by path and SHA-256. The expanded development Playwright run passed nine cases. The production-only case skipped on the development server and passed again against the final build for both preview URLs. The expanded cases compare paused clock values, event counts and samples, both pendulum states and the trail buffer across anomaly inspection. They also check for zero active audio contexts after hiding an active exposure, recovery on resume and closure on unload.
- Collision tests walk the entrance seams both ways at 10 Hz, follow a complete circuit of each apparatus, recover a corrupted pose, reject the wall and equipment centres, check the short-range desk ray, and protect the original panorama and east connection. The [numerical notes](../../SCIENTIFIC_EXPERIMENTS.md) report reference cases, seeded sampling, convergence and energy drift.

### Recording checks

The [walkthrough](laws-of-reality.webm) uses Standard at 1280 × 720. The driver used actual key input for walking and inspection and clicked the HTML controls. The recording begins in the passage, with the observatory panorama around 00:13, clock controls at 00:30, the optical bench at 00:58, pendulum controls at 01:28 and the return to the hall around 01:46. The 3,294 Chrome screencast images were sampled by arrival time into 2,583 VP9 frames at 24 FPS. These are recorded frames of the game. No concept image or synthetic intermediate frame appears.

The stereo soundtrack comes directly from the running Web Audio graph. FFmpeg logged an Opus packet-header error on the temporary browser capture during the transcode. The final WebM passed a full strict FFmpeg decode including audio. Video and Vorbis track end timestamps were 107.628 and 107.627 seconds. An 8 kHz mono analysis copy measured −31.83 dBFS RMS and −22.89 dBFS peak. The quietest complete one-second window was −32.77 dBFS RMS. Short windows showed stronger 976 and 1,260 Hz pulses in the clock gallery. The optical interval contained the 111 and 222.4 Hz hum and the Chaos interval showed the two sustained harmonic voices. These checks establish a continuous active mix, but cannot exclude a short transient at the source packet. Visual review sampled frames every four seconds through the full file, including changes to clock mode, wavelength, slit count, pendulum speed and the fictional recorder.
