# Milestone 07 walkthrough and verification

The walkthrough drives the production preview in Chrome. It starts with fresh progression keys and travels using normal game inputs and the real camera and collision code. Desktop pointer lock, touch input, resizing and graphics recovery are exercised separately by the smoke suite. These are automated browser simulations on the target laptop. A physical player did not operate the controls or listen to the speakers.

## Walkthrough

| Stage | Observed behavior |
| --- | --- |
| Entry and controls | The title scene appears before entering first person. Desktop pointer lock and drag fallback both work. Losing capture or visibility pauses movement. Touch tests cover simultaneous thumbstick and drag look, tuning, inspection and resume. |
| Environmental guidance | The cable route, warm desk and nearby inspection prompt lead into the console interaction. The spatial route and short-range prompt work in the authored approach. How readily first-time visitors read these cues remains an owner playtest question. |
| Receiver | Keyboard and touch adjust the same tuning values as the physical controls. The status progresses through carrier detection, overload and recovery, and the meter and transcript provide a silent route. Recovery appears on the instrument and in the archive. |
| Staircase | The original pose persists during the observed window. Breaking its sightline permits the transform. A return to the observation bay logs the anomaly and unlocks the south bulkhead. |
| Exit | Inspecting the unlocked bulkhead opens the passage. The player can enter, return and reach the bounded end of WORLD 00. |
| Personal artifacts | The approach and ray prompt work for the deck, postcard, board, catalogue and receipt. Inspection freezes movement, and the controls return the player to the same pose. The props remain optional. |
| Archive and accessibility | The HTML archive gives keyboard access to transmission text and discovered personal records. It remains available after graphics loss. Pause, reset, local save compatibility and reduced-motion paths have browser coverage. Physical screen-reader and zoom comfort still need owner verification. |
| Audio | Playback starts only after opt-in, with separate radio and station graphs. The benchmark runs with audio enabled after tuning. Existing tests cover graph cleanup on pause and visibility changes. |

## Usability corrections

- Holding the application JavaScript request left the previous title page blank. The static HTML now shows a loading status as soon as it is visible. The entry screen uses the same status while graphics initializes.
- At a 240 × 180 CSS viewport with the tuning hint open, Frequency was fully outside the viewport. The existing tuner scrolls within a height cap so Frequency, Gain and Leave receiver remain reachable. The test uses that viewport as a short, zoom-equivalent case.
- The initial desktop audio probe measured the shuffle at idle room level. An exploration frame could update the station graph after the session entered artifact inspection, canceling its cue mode. The mix update now checks the active session phase before applying exploration audio.

## Digital audio review

The browser probe sampled the active graphs before speaker output. The default muted state was silent. The station room tone peaked near −49 dBFS and fell to −53 dBFS during inspection. The paper, shuffle and footstep samples peaked near −38, −34 and −39 dBFS respectively, compared with −39 dBFS for the radio and −31 dBFS for the postcard surf. The sampled material stayed below digital clipping. This measures relative level at the graph. Speaker audibility and the passage mix remain physical playtest checks. [Raw digital levels](audio-levels.json)

## Reproduce

From the repository root, build the production output first.

```sh
npm run build
RECEIVER_BENCHMARK=1 PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 \
  npm run test:e2e -- tests/receiver-benchmark.spec.ts
RECEIVER_AUDIO_REVIEW=1 PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 \
  npm run test:e2e -- tests/receiver-audio-review.spec.ts
```

The benchmark verifies the renderer string and requires the Intel HD 4400. It uses a 960 × 600 viewport and emulated device pixel ratio of 1.5 to exercise each profile's cap. The visual debug display remains enabled for pose-based path assertions and publishes at most four times per second. Timings measure browser animation frame intervals. While play and tuning redraw WebGL continuously, artifact inspection redraws on demand. Raw lists store tenths of a millisecond between callbacks.

## Native graphics results

Ubuntu 26.04.1 LTS ran Chrome 157.0.8103.78 on the Intel Core i5-4210U with Intel HD Graphics 4400, Mesa ANGLE OpenGL ES 3.2 and the `schedutil` CPU governor. The measured runs used one foreground headless tab and tracing disabled.

| Profile | Duration | Drawing buffer | Intervals | Median | p95 | p99 | Longest | Over 25 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Low | 4 min 50.5 s | 816 × 510 | 17,414 | 16.7 ms | 16.8 ms | 16.8 ms | 166.6 ms | 4 |
| Medium | 37.1 s | 960 × 600 | 2,228 | 16.7 ms | 16.7 ms | 16.8 ms | 16.8 ms | 0 |
| High | 37.6 s | 1344 × 840 | 2,252 | 16.7 ms | 16.7 ms | 16.8 ms | 33.4 ms | 5 |

Low completed the full progression route and fifteen return laps between the workstation side and flooded passage. All four intervals above 25 ms fell within the opening approach and tuning. The 166.6 ms peak occurred during tuning, near a 73 ms main-thread task. All four later one-minute windows had a 16.8 ms maximum and 16.7 ms median, with no sustained frame-pacing decline in this run. The shorter High run had five intervals above 25 ms, all in the exit and passage sequence. The benchmark tracks browser frame delivery and does not establish GPU headroom or long-run Medium and High behavior.

The entry button became enabled at about 1.40 seconds on the Low localhost run. The browser reported roughly 348 kB of resource transfers, excluding the HTML navigation. A slow link and a physical touch device remain separate checks.

- [Low summary and phase timing](low.json) · [Low raw intervals](low-frames.json)
- [Medium summary and phase timing](medium.json) · [Medium raw intervals](medium-frames.json)
- [High summary and phase timing](high.json) · [High raw intervals](high-frames.json)

## Verification results

TypeScript, 44 Vitest checks and the clean production build passed. Native Chrome passed 12 production smoke tests and all three benchmark profiles. The development-only letter test was skipped in the production run. A separate native Chrome audio probe passed. The smoke tests include console checks during the core route, touch input, graphics loss and recovery, both reset paths, older saves, and production privacy and notices.
