# Receiver technical plan

## Runtime

Vite serves a React interface around one React Three Fiber canvas. The renderer uses Three.js WebGL 2 and requests the high-performance adapter. Native pointer lock and touch controls write to the same input record. The frame loop reads input, updates the player, and casts an inspection ray from the eye. React handles the entry, play, pause, settings, and archive flows. There is no separate store dependency.

The floor is a union of rectangles. A 0.27 m half-width player footprint must remain on the union and clear of axis-aligned obstacles. The solver moves along each axis in substeps for wall sliding and resistance to tunneling. The player remains at a fixed floor elevation with an eye height of 1.70 m. A separate ray against inspection bounds and occluders uses the nearest visible hit within 2 m. Render meshes add detail independently of these simplified shapes.

The active canvas draws every frame in play, on demand at entry and in menus, and suspends when the document is hidden. The game and capture rig share linear-light shading, ACES filmic tone mapping at 1.04 exposure, sRGB output and native drawing-buffer multisampling. Static geometry is merged by material and location, with independent stair bands and a separate far-structure batch. A cold key and one warm spot light the scene. Baked vertex colors on subdivided concrete surfaces carry stationary amber and turquoise bounce. Camera-independent contact decals add grounding. Distance fog and an optional pair of haze cards separate the canyon layers. The sky, planet, atmosphere and one ring annulus use procedural maps and shaders. The opaque room and planet write depth before sky shading. The reference images stay in the repository.

## Coordinate map

Coordinates are in metres. Origin is the center of the main slab on its surface. Positive X points east, positive Y points up, and positive Z points south. Values in the center column use `(X, Y, Z)`.

| Element | Center or reference point | Extent or orientation |
| --- | --- | --- |
| Main floor | (0, 0, 0) | X −6 to 6, Z −4.5 to 4.5 |
| North observation bay | (0, 0, −4.88) | X −2.3 to 2.3, extends to Z −5.25 |
| Entrance corridor | (−8.25, 0, 3.53) | X −10.5 to −6, Z 2.55 to 4.5, connects at the southwest corner |
| Player spawn | (−7.35, 1.70, 3.47) | Eye position. Yaw −π/2 faces east, pitch 0 |
| West wall | (−5.8, 1.9, −0.98) | Ends at the corridor opening |
| South wall and exit | Z 4.32 | Exit opening spans X 2.1 to 4.4 |
| North and east parapets | Outer slab perimeter | 0.9 m bodies with caps. Collision follows the parapet footprint |
| Western overhead slab | (−2.85, 4.13, −0.2) | 6.3 × 9.4 m footprint, underside at Y 3.75 |
| L-shaped partition | (−1.77, 1.35, 2.62) and (0.47, 1.35, 0.92) | Route around the east end to reach the cabinet and exit |
| Desk | (−4.96, 0.78, −0.77) | 1.15 × 2.26 m footprint |
| Receiver | (−5.07, 1.16, −1.33) | Faces east |
| Chair | (−3.52, 0.47, −0.24) | Faces the desk |
| Archive cabinet | (−0.22, 1.03, 3.87) | Faces north |
| Sealed exit | (3.25, 1.29, 4.31) | Faces north |
| Floor cables | From (−5.44, 0.019, −0.57) below the desk, around the L partition, to (5.52, 0.019, 1.65) | Five lanes feed into a deck service box. The exterior run starts below the parapet |
| Nearest exterior piers | X/Z (−9.6, −10.5), (3.5, −14.7), (16.4, −14), (23, −2.8) | Layered piers roughly 59 to 76 m high |
| Suspended spiral stair | Axis X 11.2, Z −8.9 | 2.02 to 4.48 m tread radii. Runs from roughly Y −23 to 23 |
| Ringed planet | (0, 32, −233) | 38 m scene-space sphere radius and 76 m outer ring radius |

## Graphics settings

Low caps DPR at 0.85 and uses diffuse, albedo-only architectural materials, baked occlusion and distance fog. Medium caps DPR at 1 and uses shared PBR normal and roughness maps on the room's near surfaces, plus two distant haze cards. High caps DPR at 1.4 and adds denser contact occlusion and a 512 × 512 PCF desk-lamp shadow map cached for the static room. Each profile respects native DPR. Low and Standard use a 1.85 million pixel drawing-buffer ceiling. High uses a 4.15 million pixel ceiling, which permits full 1080p at DPR 1 and up to 1.4× at 1080p on a HiDPI display. The persisted identifier `standard` still selects the middle tier. The debug overlay reports camera pose, draw calls, triangles, actual drawing-buffer dimensions and renderer DPR. Low uses no post-processing. The browser negotiates native MSAA samples for the WebGL context.

## Production hardware targets

| Role | System | Objective |
| --- | --- | --- |
| Primary visual production | HP Omen, GeForce RTX 5060 Laptop GPU with 8 GB dedicated VRAM, Ryzen 7 reported as 8000 HX series, 16 GB RAM, 1 TB SSD | High at 1920 × 1080 and 60 FPS |
| Development and minimum compatibility | Ubuntu, Core i5-4210U, integrated Intel HD Graphics 4400, approximately 8 GB RAM | Low at 30 FPS or higher |

The Omen CPU SKU and GPU power limit remain unconfirmed. Use visual evidence and measurements from the primary hardware to decide High budgets for subsequent worlds. Standard is the intermediate tier. Results for Standard and High on Intel record compatibility. This revision preserves the existing graphics setting IDs and save schema. The browser's GPU preference is a hint, so confirm the actual WebGL renderer on each machine. [Private Windows package and benchmark procedure](OMEN_PLAYTEST.md)

## Hardware benchmark checklist

1. Use a production build via `npm run build` and `npm run preview`.
2. Record OS, Chromium version, the WebGL renderer from browser GPU information, power mode, viewport, and DPR. Confirm the actual WebGL renderer matches the hardware under test.
3. At Low quality, enter, walk the corridor and archive route, inspect the three objects, then face the exterior for at least 20 seconds. Record draw calls and triangles with the debug overlay. Capture a browser performance trace with debug disabled and record median, p95 and p99 frame time.
4. Repeat at Medium and resize the window. Check that Escape, tab changes, reset, and graphics recovery leave the game usable.
5. Report the viewport, graphics profile, renderer, and actual measurements together. Identify software rendering separately from either hardware benchmark.

## Milestone 01 verification

The production HTML, CSS, JavaScript, and favicon total about 322 kB after gzip estimates. Chrome 157 rendered the Low profile at 0.85 DPR using ANGLE with SwiftShader. Two views at a 960 × 600 viewport submitted 7 and 20 draw calls and roughly 16,000 and 20,900 triangles. These are view samples, and the integrated-GPU frame-time benchmark is pending.

TypeScript, 16 Vitest checks, the Vite production build, and four Playwright smoke tests passed. The browser suite used the production preview and covered pointer lock, resize, pause and resume, reset, settings persistence, all three inspections, touch input, and WebGL context recovery. The pointer-lock smoke test recorded no browser console warnings or errors.

## Milestone 01.1 verification

TypeScript, 20 Vitest checks, the production build, and five Playwright tests passed. Browser input tests turned the rendered camera while walking, while strafing along a wall under pointer lock, and while moving with the touch thumbstick. Each of the three inspection prompts and placeholder messages was verified before and after a pause and resume.

At spawn with the same 960 × 600 viewport and Low profile, Chrome with SwiftShader submitted 19,360 triangles across 20 draw calls, down from 20,902 triangles across 20 calls. The cable meshes and mounts use 5,788 triangles in total and share the existing prop and exterior cable batches. No frame-time measurement was taken.

## Milestone 02 visual verification

The four fixed camera views, before-and-after captures, raw counters and native Intel timing samples are in the [Milestone 02 comparison](screenshots/milestone-02/README.md). The QA page renders the same Receiver scene and sits outside the game’s production entry point. Camera positions and quality settings are fixed in the capture source.

## Milestone 03 visual verification

The capture rig records eight matched stationary views, graphics-profile samples, and a 180-second repeatable route through the scene. It advances the same collision-aware player movement used by the game. Pointer lock, touch, inspection, pause, persistence, and recovery are tested separately through the production app. [Visual passes and performance results](screenshots/milestone-03/README.md)

The production build, TypeScript checks, 22 Vitest checks and five Chrome Playwright tests passed. Browser coverage includes switching quality profiles and preserving the Medium setting on reload.

## Milestone 04 signal model

From the Receiver prompt, E or **Inspect** releases pointer lock and focuses the camera on the physical console. The player pose stays in memory while movement is suspended. Escape or **Leave receiver** returns to the pause menu, where **Resume** supplies a fresh pointer-lock gesture. The approach still uses the scene’s raycast and two-metre range.

The simulated baseband is sampled at 2,048 Hz in 256-sample blocks. The source mixes a phase-coherent pilot at 448 Hz, three stationary interference tones, and seeded broadband noise. The pilot changes envelope between the two halves of each block, with the second half at 52% amplitude. The tuner correlates each half with sine and cosine references at the chosen frequency. Their I/Q magnitudes and phase agreement estimate carrier strength and pilot identity. Reconstructing those projections produces the narrow-channel signal displayed on the CRT. A small residual from the raw input represents incomplete rejection.

Gain multiplies the selected waveform and residual together. The limiter measures what fraction of the samples would exceed full scale before clipping the display. A lock requires adequate signal level, pilot coherence, and less than 2.5% clipping for 2.4 consecutive seconds. Moving either control, dropping below the thresholds, or missing the timing window resets the hold. The detector accepts measured signal evidence and never compares a dial position with the carrier configuration.

The simulation processes representative blocks at 20 Hz. The scope reuses a 512 × 294 canvas texture on the glass, caches its static grid backdrop, and stops redrawing after recovery while preserving the recovered record on the physical CRT after leaving the console or reloading. Optional radio audio uses a separate quiet monitoring mix derived from measured quality, serializing asynchronous context initialization against concurrent clicks or premature exit, with smoothed gain and context disposal after leaving or losing focus. This is a simplified teaching model using a known amplitude pilot, with a fixed scan band and no RF propagation or real transmission decoding.

The typed `signal-recovered` event carries a transmission record. A versioned local storage list keeps recovered IDs, with metadata and authored text in the content registry. The same record drives the CRT, inspection notices for the receiver and archive cabinet, and the HTML archive, while the exit stays sealed until the anomaly is discovered.

## Milestone 05 anomaly and exit progression

A data-driven anomaly state machine in `src/game/anomalies/anomaly.ts` tracks `dormant`, `armed`, `unobserved`, `transformed`, `discovered`, and `resolved` states in `lost-signal:anomalies:v1` without altering `lost-signal:transmissions:v1`. After Transmission 001 is recovered and the player exits instrument mode, the staircase anomaly arms, triggers a brief non-flashing-safe desk lamp dip, and shifts the bulkhead indicator.

While active in play, `VisibilityMonitor` evaluates conservative bounding boxes against the camera frustum and sightline occluders inside `useFrame` with zero per-frame React updates. Once a 4 s normality window and 650 ms continuous unobserved interval elapse with both staircase poses outside the frustum, the existing `exterior.staircase` geometry batch switches to a horizontal pose (`position [8.5, 4.2, -21.0]`, `rotation [0, -0.06, π/2]`) clear of piers, spans, cables, and the station platform. Observing the transformed staircase for 350 ms (or confirming exterior observation via the accessible Archive action) logs `ANOMALY 001` and unlocks the south bulkhead.

Opening the unlocked exit swaps collision to `getFloors(true)` and `getObstacles(true)` and swings the bulkhead outward into a short transitional concrete passage (`Z 4.45` to `10.2`, `X 2.15` to `4.35`) with a shallow dark water shader plane, bounded at `Z = 10.35` by a parapet and mullions. Optional `canyonAudio.ts` plays a restrained canyon resonance on transformation and distant passage water ambience when station audio is enabled. **Reset Position** preserves progress; **Reset Progress** in Settings confirms before clearing both storage keys.

## Milestone 06 personal artifacts

The Receiver shares one two-metre inspection ray for the console, exit, cabinet and personal artifacts. `artifactPlacements` in `layout.ts` provides aim volumes and placement anchors. Artifact geometry joins the existing static prop batch. The HTML inspection panel keeps the current camera pose and uses the canvas demand loop. **Return to exploration** resumes from the same pose and supplies the gesture desktop pointer lock needs. Escape, blur and tab hiding go through the existing pause behavior.

`src/content/artifacts.ts` holds editable text, display names, approval state, and optional behavior and sound. The visible deck preview takes five cards from a fully shuffled 52-card deck each time. Fisher–Yates chooses uniformly among the remaining positions at every step, and the exact factorial uses BigInt. Archive records share the semantic HTML renderer with inspection, including after WebGL loss.

`lost-signal:artifacts:v1` stores a deduplicated list of known IDs separately from transmission and anomaly progress. It tolerates missing and malformed storage. **Reset Position** preserves it. Confirming **Reset Progress** clears all three records. The letter and its placement are available only when Vite runs its development server. The production-preview suite scans the built files and checks that stale development discoveries cannot expose drafts in the archive.

Station sound remains opt-in for the current session. One station audio graph handles the electrical hum, M05 structural resonance and passage water, and one bounded procedural cue at a time. Footsteps follow accumulated collision-constrained travel. Paper, shuffle and postcard cues reuse the filtered noise buffer. Inspection keeps the graph active at lower room-hum level and cancels the last cue on return to walking. Pause, mute, visibility changes and failure dispose of the graph. The radio monitor keeps its existing graph and DSP.

For hardware comparison with M05, use the same 960 × 600 Low profile at a native 0.85 DPR cap. Capture active traversal past the workstation and an inspection sample with repeated shuffles. The inspection overlay can update while the WebGL scene is idle. Record browser presentation timing separately from WebGL draw calls, and confirm the Intel renderer before comparing with the earlier native sample. [Milestone 06 captures](screenshots/milestone-06/README.md)

## Milestone 07 vertical-slice verification

The production-preview benchmark exercises the same React interface, camera, WebGL scene, movement and audio used by a visitor. It moves through the receiver tune and recovery, card shuffles, anomaly activation and passage. The Low run repeats the station and passage route for approximately five minutes. Medium and High repeat the shorter full progression route. Native graphics are required by the renderer check. The benchmark records the raw browser animation intervals, phase and minute summaries and main-thread long tasks. Playwright tracing is disabled for the performance runs. The pose overlay remains enabled for navigation assertions.

The public build uses the existing publication filter and now includes third-party license notices. The supported private handoff is the complete production output. The letter is available only through the local development server. [Walkthrough and hardware data](screenshots/milestone-07/README.md) · [Private preview preparation](RECEIVER_PREVIEW.md)


## Milestone 07A.1 visual verification

The [cinematic foundation log](screenshots/milestone-07a.1/README.md) records seven matched views, renderer configuration, and target-hardware measurements for the production walkthrough and isolated effects. The revised Gemini concept governs rendering and atmosphere. The original plans continue to govern the station geometry.


## Milestone 07A.2 material verification

Material definitions share local PBR maps, physical UV projections, and a neutral start-up fallback. The Receiver keeps its established lighting and uses the same controls, bounds, camera and world data. [Material workflow](MATERIAL_PIPELINE.md) · [Matched QA and Intel benchmark](screenshots/milestone-07a.2/README.md)


## Milestone 07A.3 static props

The scene can load a local glTF or GLB as a static prop. The prop cache shares decoded geometry and embedded resources across live instances. Collision, inspection volumes and light placement come from the Receiver's layout and authored coordinates. An original headphone GLB uses the same shared materials as its procedural fallback. [Prop workflow](PROP_PIPELINE.md) · [Matched QA and Intel benchmark](screenshots/milestone-07a.3/README.md)


## Milestone 07A.4 celestial rendering

A modular celestial pipeline under `src/game/rendering/celestial/` separates cosmic sky, spectral starfield, and ringed gas giant rendering from Receiver room physics and anomaly bounds. All sky and planetary detail textures are synthesized deterministically on CPU startup, leaving atmospheric perspective (`#243d4d` exponential fog at `0.0112`), `distant` vertex grading, and the High-quality `ActiveScope` / `StationArchitecture` optimizations documented for future worlds. [Celestial pipeline](CELESTIAL_PIPELINE.md) · [Matched views and Intel benchmark](screenshots/milestone-07a.4/README.md)


## Milestone 07A.5 final integration and freeze

WORLD 00 (*The Receiver*) is complete and frozen as the playable vertical slice and reference environment for future worlds. Milestone 07A.5 finishes visual storytelling (`workstation.ts` desk props and `bakedLighting.ts` lower-slab/parapet patina), unifies the station instrument UI in `src/style.css` (charcoal, aged cream, warm amber, and CRT phosphor green with quiet diagnostics), smooths overlapping/exit cue fades in `src/game/signal/canyonAudio.ts`, and adds local Photography Mode (`src/game/core/photography.ts`, `CaptureBridge` in `WorldCanvas.tsx`, `useGame.ts`, `App.tsx`) using synchronous render-on-demand capture while preserving `preserveDrawingBuffer: false` and zero external requests.

Native Intel HD Graphics 4400 verification investigated M07A.4's Medium `102` `>25 ms` outlier (isolating it as a single transient warmup spike during tuning with zero slow frames in exterior skyline views) and completed a sustained **5-minute Low walkthrough (`311,314 ms`, 16 laps, audio active)** at `16.7 ms` median/p95 (`16.8 ms` p99, `3 / 18,672` frames `>25 ms`), alongside `1 / 2,271` slow frames on Medium (`p99: 16.8 ms`, zero long tasks) and `3` `>50 ms` frames on High (`p95: 33.3 ms`). Planned post-freeze work (M08–M16: `Memory Tide` through `Outside the Delivery Zone`, traversal, variable-gravity volumes, and world registry) is governed by [World architecture](WORLD_ARCHITECTURE.md) and [Creative Bible 2.0](the-lost-signal-design-bible.md). [Matched views and 5-minute Intel benchmark](screenshots/milestone-07a.5/README.md)


## Milestone 08 multi-world architecture and movement

Milestone 08 separates the reusable multi-world engine shell (`WorldCanvas`, `useGame`, `player.ts`, `collision.ts`, `photography.ts`, `session.ts`, `progress.ts`, `registry.ts`) from World 00 (*The Receiver*) without modifying Receiver artwork, DSP, anomalies, or artifacts, and connects the south flooded passage (`Enter Memory Tide`) to a code-split World 01 (*Memory Tide*) sandstone stepwell traversal prototype (`Return to The Receiver`).

3D collision and Velocity Verlet vertical physics add frame-rate-independent `3.2 m/s` jumping (`~0.52 m` apex under `9.81 m/s²`), `0.24 m` step-up tolerance, overhead ceiling clamping, full-height Receiver barrier hardening, large-`dt` substepping, and deterministic out-of-bounds recovery across desktop (`Space`) and touch (`Jump`) controls ([Movement system](MOVEMENT_SYSTEM.md), [World architecture](WORLD_ARCHITECTURE.md)). Ten consecutive Receiver ↔ Memory Tide cycles (20 transitions) confirmed stabilized WebGL2 counts (`40` geometries / `13` textures in Receiver; `5` geometries / `3` textures in Memory Tide), single-context audio disposal (`created: 21, closed: 20`), zero JS heap drift, and preserved native Intel HD Graphics 4400 Receiver pacing (`16.7 ms` p95 Low, `16.8 ms` p95 Medium with `0` >50 ms frames, `33.3 ms` p95 High). [M08 evidence, benchmarks, and cycle measurements](screenshots/milestone-08/README.md)

### Milestone 09 (`Memory Tide` Production Validation)

World 01 expands from the `6.57 kB` blockout into a complete `30.01 kB` lazy-loaded sandstone courtyard module (`~500 kB` decoded local WebP sandstone/flagstone/ornament sets, `12–14` draw calls, `33.2k` Low / `76.0k` Medium & High triangles) while holding **World 00 frozen**. Sustained native Intel HD Graphics 4400 profiling (`341.6 s` Low walkthrough across `20,470` frames) held `16.7 ms` median / `16.8 ms` p99 frame pacing with `0` long tasks, while Medium held `16.7 ms` median (`16.8 ms` p95) and High with planar `896 px` water reflections + 512px shadow map held `33.3 ms` median (`33.4 ms` p99). Ten repeated Receiver ↔ Memory Tide transitions settled flat at `14 / 6` (Memory Tide) and `40 / 13` (Receiver) WebGL allocations with `21 created / 20 closed` AudioContexts. [Memory Tide design](MEMORY_TIDE_DESIGN.md) · [Water rendering](WATER_RENDERING.md) · [M09 evidence & benchmarks](screenshots/milestone-09/README.md)

## Milestone 09.1 transition immersion, visual refinement, and reliability investigation

Milestone 09.1 builds on commit `489a43f` without altering World 00 visuals, adding Cold Storage, or weakening existing progression:

- **Dev Missing-Architecture Investigation**: Repeated seeded and cold transitions on `vite --host 127.0.0.1 --port 5173` rendered cleanly (`15–17` draw calls, zero page/console errors) and did not reproduce the transient pre-M09 manual dev glitch directly. Code audit nevertheless surfaced and eliminated four fragility paths: (1) uncomputed bounding spheres / frustum culling on populated `InstancedMesh` buffers (`MemoryTide.tsx`, `Foliage.tsx`), (2) unguarded `gl.setRenderTarget` / `gl.clippingPlanes` / `gl.shadowMap.autoUpdate` state inside `WaterBasin.tsx`, (3) un-cached async `1×1` placeholder texture swaps in `surfaceLibrary.ts`, and (4) post-paint camera/shadow sync (`useLayoutEffect` in `WorldCanvas.tsx`) plus positive `SkyDome.tsx` `renderOrder`.
- **Visual & Threshold Refinements**: Regenerated stone/flagstone/ornament maps with eroded courses and higher normal relief (`generate-sandstone.py`), sculpted `LatheGeometry` *kumbha* pillar bases/dado ribs/*madal* capitals and scalloped *kangura* merlons (`kit.ts`), baked contact-shadow pads, capillary waterline dampness, East alcove storytelling props, recessed North concrete & South frost-travertine thresholds (`buildCourtyard.ts`), FBM sunset clouds (`SkyDome.tsx`), calmer basin reflections (`WaterBasin.tsx`), and walk-through `walkZone` + atmospheric veil transitions (`registry.ts`, `useGame.ts`, `App.tsx`, `style.css`).
- **Measured Native Intel HD Graphics 4400 Results**: `Low` held `16.7 ms` median / `16.7 ms` p95 (`333.4 s`, `19,981` frames, `41.7k` tris, `14–15` calls), `Medium` held `16.7 ms` median / `33.3 ms` p95 (`113.4k` tris, `14–16` calls), and `High` held `33.3 ms` median / `33.4 ms` p95 (`113.4k` tris, `0` long tasks). Ten repeated transition cycles stayed flat at `16 / 6` (Memory Tide) and `40 / 13` (Receiver) GPU objects with `21 created / 20 closed` AudioContexts. [M09.1 evidence & benchmarks](screenshots/milestone-09a/README.md)

### Milestone 09.1.1 (`Memory Tide` Collision & Structural Hotfix)

Hotfix on `46e8b39` resolved three verified defects without altering World 00 or visual style: (1) converted `addRoofCornice` (`kit.ts`) from full-span plates into hollow perimeter cornice rings and split 2F flagstones around `[2.15..3.45, -2.84..+2.60]` with a U-shaped 2F stairwell guardrail (`buildCourtyard.ts`, `layout.ts`), (2) extended `ceilingClearanceY` (`collision.ts`, `player.ts`) to enforce finite `world.floors` `minY` undersides (`3.28 m` 2F deck) during jumps, and (3) removed floating SW/SE corner *chhatris* onto the South Departure roof (`[-4.2, 5.42, 18.4]`, `[+4.2, 5.42, 18.4]`), seated East/West colonnade roofs flush on capitals (`4.76 m`), and grounded the distant `Z = 58` *chhatri* on a solid `5.4 × 5.3 × 5.4 m` sandstone tower. [M09.1.1 hotfix evidence](screenshots/milestone-09a-hotfix/README.md)

## Milestone 10 (`Cold Storage` World 02 Production)

World 02 (*Cold Storage*) builds on `f0ec217` as a `31.97 kB` (`12.40 kB` gzip) lazy-loaded chunk (`src/game/worlds/coldStorage/`) reusing existing local concrete/paving/timber/enamel WebP sets with zero added texture files. Deterministic ridged-FBM alpine terrain (`MountainTerrain.tsx`), blue-hour twilight sky (`BlueHourSky.tsx`), interior-masked falling snow (`SnowSystem.tsx`), `128²` frosted glazing (`coldStorageMaterials.ts`), grounded cliff piers + `18 × 0.18 m` exterior staircase (`buildFacility.ts`, `layout.ts`), restoration workstation, frozen records vault, seated mountain-view overlook (`seat?: SeatView`), snow footsteps (`'snow-step'`), and `'restoration'` audio cues integrate cleanly with `useGame`, `WorldCanvas`, and `progress.ts`. [Cold Storage design](COLD_STORAGE_DESIGN.md) · [Terrain pipeline](TERRAIN_PIPELINE.md) · [Snow rendering](SNOW_RENDERING.md) · [M10 evidence & benchmarks](screenshots/milestone-10/README.md)

### Milestone 10A.1 (`Alpine Landscape & Atmospheric Production`)

Upgraded Cold Storage's exterior on `4d9a143` into a 3-layer ridged-FBM alpine range (`nearCliff`, `midMountains`, tapered `farPeaks`) with a `128²` mineral/strata detail map, readable shaded snow & lavender-pink alpenglow ridges, 10 clustered 3-tier snow-dusted spruce groves (`110`/`190`/`260` instances), a carved-shelf research outpost with dual-cable tramway & 2 gondolas, irregular wind-drifted snow fillets (`addSnowFillet`), and warm-emissive frosted archive windows under balanced blue-hour fill lighting. Sustained **5-minute Low walkthrough (`300,008 ms`, `18,002` frames)** on native Intel HD Graphics 4400 held **`16.7 ms` median / `16.7 ms` p95 / `16.8 ms` p99 (`0` frames `>25 ms`)**, alongside `Standard` `16.8 ms` p95 and `High` `33.3 ms` p95. [M10A.1 evidence & 5-minute Intel benchmark](screenshots/milestone-10a.1/README.md)

### Milestone 10A.1R

Cold Storage High adds a sculpted eastern cirque and rear range, slope- and elevation-dependent snow, triplanar mineral detail, and height-dependent valley haze. It uses a cached 1024² directional shadow, the existing PBR sets and ACES tone mapping. The World 02 terrain test evidence records geometry and frame-time costs by preset. [Matched evidence and performance](screenshots/milestone-10a.1r/README.md)

### Milestone 10A.2

Cold Storage adds batched, original interior models, one procedural label texture, and a movable reel pair. WebGL 2, existing material caching, and the three quality IDs carry forward. The M10A.1R landscape geometry and collision shell remain in place. Pick High on the HP Omen once available. Native Intel timing, visual review and transition checks are recorded with the build. [Interior production report](screenshots/milestone-10a.2/README.md)

### M11.1 · Local residential review

Run `node scripts/anomaly/review.mjs` for the playable camera captures, preset switching, controls, sound shutdown, scene remounts and reduced-motion check. Run `node scripts/anomaly/benchmark.mjs` separately while the machine is idle. Each script starts and closes a Vite server on loopback port 5181 and launches installed Chrome requesting native ANGLE OpenGL. The benchmark opens a fresh page per preset and holds forward for 20 seconds. Verify the renderer string, destination Z, frame distribution and image requests in [the evidence](screenshots/milestone-11.1/README.md). These are development measurements because production excludes World 03. Retain the production smoke route for the three released worlds. Measure the 1080p High target on the Omen when available.

[Urban assets](URBAN_ASSET_PIPELINE.md) · [Wet road](WET_SURFACE_RENDERING.md) · [Rain and audio](RAIN_RENDERING.md)

### M11.2 · Commercial route

Start the dev server and open `/?preview=anomaly`. Use C for the crossing, R for the original hero, E to inspect and Escape to review entries. Follow [the visibility and resource contract](ALTERNATE_REALITY_RENDERING.md).

Run the following separately on an idle machine with Chrome and native WebGL 2. Each script owns loopback port 5181. Preserve the submitted evidence before rerunning because captures use stable filenames.

- `node scripts/anomaly/other-lives.mjs` captures High and Low views, inspects the four panes through the player camera, checks pointer lock, sound shutdown, four unload cycles, persistence and reduced motion. It fails on warnings, errors or nonlocal requests.
- `node scripts/anomaly/market-benchmark.mjs` samples renderer counters with the window group hidden and visible at the same pose. It then aligns north and walks at normal speed for 65 s on Low and 25 s on each other preset. At Z below −100.6 only Z is returned to the starting line. Keep the tab visible. Inspect renderer, buffer dimensions, laps and percentiles in [the results](screenshots/milestone-11.2/intel.json).
- Run the existing production smoke tests against a fresh build. Confirm no commercial strings in the bundles. The three released worlds retain their registry, progress schema and routes. The RTX 5060 Laptop GPU still needs a native High measurement.

### M11.3 · Station review

Use the local Vite preview. C goes to the commercial view, T to the entrance, and R returns to the original residential spawn. The gravity lab has a separate URL in [the movement notes](DIRECTIONAL_GRAVITY.md). Stop other benchmarks before taking measurements. Scripts launch installed Chrome with native ANGLE OpenGL and own loopback port 5181. Run separately. Capture filenames are stable and reruns replace the evidence.

| Command | Purpose |
| --- | --- |
| `node scripts/anomaly/gravity-lab.mjs` | Two return journeys with jumps and reset in the small technical scene |
| `node scripts/anomaly/station-review.mjs` | High and Low stills from scripted poses, including the hall, curve, look back and board |
| `node scripts/anomaly/station-route.mjs` | Live input, jump and guard tests, silent canvas recording, end wall, world-ray discovery, return, sound cleanup, then simultaneous touch movement and jump under reduced motion |
| `node scripts/anomaly/station-benchmark.mjs` | Fresh context for each quality. Optionally append one of `low`, `standard`, `high`. Counters at the hero pose, then hold W from chart Z −122 to the end and restart the approach. |

Review [native measurements and captures](screenshots/milestone-11.3/README.md). Record frame percentiles and inspect the renderer string. Preserve the existing High settings until Omen hardware is available. Recheck the three production worlds with native Chrome after building. The preview's controls, gravity and station must remain absent from production chunks.

### M11.4 · Crossing review

Use the development server at `/?preview=anomaly`. X enters at −207, T at −97, C at the shops and R at the original residential viewpoint. The isolated lab URL remains unchanged. The ordinary build excludes the preview. Check the shipped chunks for preview-only identifiers. Keep saved settings and production world IDs unchanged.

Run the following from the project root with native Chrome. Each script owns port 5181. Run one at a time. The recording and captures overwrite local evidence.

| Command | Coverage |
| --- | --- |
| `node scripts/anomaly/crossing-review.mjs` | Scripted stills, High and Low from the same pose, local requests and console |
| `node scripts/anomaly/crossing-route.mjs film` | X, M, uncut walk and jumps through turn one with game audio, then reverse and mute |
| `node scripts/anomaly/crossing-route.mjs audio` | Turn two, idle and reverse plucks and context shutdown |
| `node scripts/anomaly/crossing-route.mjs cleanup` | Reset, repeated inspection and exit, WebGL counts, Standard mirror disposal and reload |
| `node scripts/anomaly/crossing-route.mjs touch` | X, simultaneous movement and jump, peripheral mask and reset |
| `node scripts/anomaly/crossing-benchmark.mjs low` | 116 seconds from X to the terminal barrier. Substitute standard or high for a 41 second sample starting at the hero view. |

Before measuring, close competing graphics workloads. Confirm the renderer and buffer dimensions in the [saved samples](screenshots/milestone-11.4/README.md). The first observed frame includes development startup. Hero resource counters precede timed walking. Stage counters are sampled as each marker passes. Frame intervals use requestAnimationFrame. On the Omen, run High at 1920 × 1080, record the power profile and repeat the full walk before adjusting quality. Intel High is a compatibility check only.

### M11.5 · Production Anomaly

Run the Anomaly integration spec on the production preview. The old-save fixture begins at the Cold Storage departure with its restoration and overlook entries recorded. The tests then use ordinary game input to traverse the thresholds and districts. For the art gallery, use `node scripts/anomaly/chapter-review.mjs` with native Chrome. Use `node scripts/anomaly/chapter-benchmark.mjs low` for the connected five-minute chapter sample. Standard and High use the same first urban and station section, then jump to the crossing approach. The benchmark uses the development renderer for detailed counters. Transition travel is measured separately in production. See [the evidence report](screenshots/milestone-11.5/README.md).

## M12.1 observatory verification

Use `npm run dev` for the Singularity observatory and celestial laboratory. The playtest and resource scripts create loopback-only Vite servers on their documented ports. Run `node scripts/singularity/review.mjs benchmark` with native Chrome and confirm the unmasked WebGL renderer in the output. The sustained Low sample targets 300 seconds, and the 1920 × 1080 High sample on Intel is a compatibility observation. Revisit the 1080p High target on the owner’s RTX 5060 laptop when available. An Intel result provides no measured RTX estimate.

Run `ARTIFACT_PREVIEW=1 PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 npm run test:e2e -- tests/singularity.spec.ts` for the isolated preview. Run production Playwright without `ARTIFACT_PREVIEW` to exercise the existing journey and prove URL exclusion. Review the [M12.1 evidence](screenshots/milestone-12.1/README.md) for device, captures and results.

## M12.1A matched observatory review

The refinement uses `node scripts/singularity/review.mjs benchmark` with the M12.1 route and viewport sizes. The same driver exports the review stills with `plates` and the walkthrough with `film`. `SINGULARITY_EVIDENCE` selects the output directory for a baseline worktree. Run native Chrome with GPU access and confirm the adapter from the raw report. The contact and floor marking textures are static and no new render target is allocated. [Matched evidence and verification record](screenshots/milestone-12.1a/README.md)

## M12.2 · Scientific instruments

Read [the scientific models](SCIENTIFIC_EXPERIMENTS.md), [extension layout](SINGULARITY_ARCHITECTURE.md) and [evidence log](screenshots/milestone-12.2/README.md). The controller lives across quality changes. Each visible instrument has its own renderer with disposable meshes and maps. Simulation stepping follows room occupancy. One shared WebGL canvas has no trail accumulation render target. The existing station audio session owns all oscillators and closes the context on mute, unload, hide and failure.

With desktop GPU access, run the following on loopback. Keep the native benchmark separate from the captures. Confirm the GPU string and inspect the raw counts and frame intervals, including tails. Test all new modes against the development entry. Rerun production exclusion against the build without ARTIFACT_PREVIEW.

```sh
npm run typecheck
npm test
npm run build
ARTIFACT_PREVIEW=1 PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 npm run test:e2e -- tests/singularity.spec.ts
export SINGULARITY_EVIDENCE=docs/screenshots/milestone-12.2
node scripts/singularity/review.mjs disk
node scripts/singularity/review.mjs labs
node scripts/singularity/review.mjs lab-film
node scripts/singularity/review.mjs lab-perf
```

The walk driver supplies yaw and pitch between waypoints and uses normal forward input and in-world collision throughout the route. Individual instrument measurements and comparison plates start from specified player positions. The benchmark enables audio, operates each instrument at maximum playback or detection rate, then repeats room visits and unloads. The route includes pauses to operate controls. Chrome requestAnimationFrame intervals describe presentation cadence and include JavaScript and scheduling delays. They cannot isolate shader time.

Use `node scripts/singularity/review.mjs lab-active` to operate each desk and capture the advancing instruments and Archive. The per-shot checks compare elapsed simulation time or accumulated counts before and after the photograph. The benchmark writes a replacement JSON atomically after each measured segment. If interrupted, `node scripts/singularity/review.mjs lab-perf resume` preserves completed segments, checks Chrome version and adapter identity for a partial preset, and warms all rooms before continuing. Use a separate evidence directory for a fresh comparison when rendering or workload changes.

The M12.2 runtime budgets, actual frame intervals and caveats are in the [measurement report](screenshots/milestone-12.2/README.md). All four production worlds still use their existing registry and discovery allowlists. The preview controls and rendering modules enter only through the existing development guard.

## M12.3 · Event Horizon verification

Run the Singularity on the development server only. In the preview, face the panorama and turn east. The laboratory archive can be empty. Walk out, look back, stop at the two bays, sit and photograph the lens. Enter the last hall, inspect, cancel, repeat, activate and return through the east passage. Confirm that the laboratory controls still work. Check touch, reduced motion, mute, pause, resize, tab hiding, position reset and preview unload.

```sh
npm run typecheck
npm test
npm run build
ARTIFACT_PREVIEW=1 PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 npm run test:e2e -- tests/singularity.spec.ts
PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 npm run test:e2e -- tests/singularity.spec.ts -g 'keeps the Singularity URL'
node scripts/singularity/review.mjs walk-perf
node scripts/singularity/review.mjs walk-plates
node scripts/singularity/review.mjs walk-film
```

The walk scripts use the M12.2 review harness with Vite loading the same TypeScript plan as the preview. The automated visitor holds W and steers the view along the route. The full benchmark leaves recording off, turns audio on and includes backtracking. The Low interval lasts at least 300 seconds. Standard and High use one round trip each. The Low optical check operates the corrected detector at 5,000 hits/s for 84 seconds with resets before saturation. Follow the hardware procedure above for power and renderer checks.

The report is replaced atomically after each complete segment. Use `node scripts/singularity/review.mjs walk-perf resume` to retain the existing samples after an interruption. Use a fresh `SINGULARITY_EVIDENCE` directory for a changed workload. The [evidence index](screenshots/milestone-12.3/README.md) records hardware, measurements and review limitations.

### M12.3 production smoke selection

Use the built preview with one worker. The first group includes the production-only Singularity URL case. The second exercises loading failure, interruption and crossings between existing worlds. Both commands use the native Intel Chrome path.

```sh
PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 timeout -k 10 185s npm run test:e2e -- tests/receiver.spec.ts tests/singularity.spec.ts -g 'looks while walking|turns while strafing|supports simultaneous thumbstick|can read the archive|migrates M04|ships notices|keeps the Singularity URL|opens and adjusts the instrument'
PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 timeout -k 10 320s npm run test:e2e -- tests/multi-world.spec.ts tests/anomaly-world.spec.ts -g 'crosses Receiver and Memory|connects the restored|handles failed and interrupted'
```

The recording driver keeps JPEGs in process memory and the source audio in a temporary file. Preserve any completed WebM before attempting recovery. The [stream report](screenshots/milestone-12.3/recording-check.json) records its SHA-256 and decoded frame count. A read-only verification can be run independently of capture.

```sh
cd docs/screenshots/milestone-12.3
timeout 20s ffprobe -v error -count_packets -show_streams -show_format last-experiment.webm
timeout -k 5 95s ffmpeg -nostdin -v error -xerror -err_detect explode -progress pipe:1 -i last-experiment.webm -map 0:v:0 -map 0:a:0 -fps_mode passthrough -f null -
```

## M12.4 · Production Singularity

Build once before launching a production browser suite. Keep that output directory fixed until the suite closes. Replacing hashed lazy chunks while a journey is in progress can interrupt the later handoff.

```sh
npm run typecheck
npm test
npm run build
PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 ANOMALY_FRESH_JOURNEY=1 timeout -k 10 790s npm run test:e2e -- tests/anomaly-world.spec.ts -g 'walks all four'
PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 timeout -k 10 360s npm run test:e2e -- tests/singularity-production.spec.ts
```

Set `ANOMALY_EVIDENCE_DIR` for fresh-route screenshots and `SINGULARITY_PRODUCTION_EVIDENCE` for laboratory shots. The browser driver reads the existing player-enabled diagnostics and uses normal inputs for every movement and interaction. It writes no debug pose or progress shortcuts on the fresh route. Targeted tests seed the arrival or terminal save to isolate the chapter.

Set `SINGULARITY_PRODUCTION_BENCH=low` and select the case named **runs the production laboratory, seat and hall route** for the sustained native sample. Use `standard` or `high` for individual round trips. Record renderer and power state, close other graphics workloads, and leave screenshot and video capture off. Each completed preset writes its own JSON report by atomic replacement. [Evidence and test results](screenshots/milestone-12.4/README.md)

The opt-in production recording starts from a terminal-platform save and walks through both the dial interaction and the final readiness action. Keep the supplied destination separate from the tracked evidence folder. The driver saves timestamped JPEGs before transcoding so a media failure can be retried independently.

```sh
PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 SINGULARITY_PRODUCTION_FILM=playtest.local/m124/production-film-raw timeout -k 10 215s npm run test:e2e -- tests/singularity-production.spec.ts --trace off -g 'records the production dial'
timeout -k 5 140s node scripts/singularity/encode-production.mjs playtest.local/m124/production-film-raw docs/screenshots/milestone-12.4/production-walkthrough.webm
```
