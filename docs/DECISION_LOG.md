# Milestone 01 decision log

## Spatial interpretation

The floor plan governs the 12 × 9 m slab, southwest entrance, solid west and south boundaries, north and east parapets, and the eastern stair. The hero view governs the warm desk against the cold monumental view. The reverse view governs the cabinet and exit finishes and their relationship to the passage. The repository supplied the references as PNGs directly in `concept-art/`.

The floor plan shows an angular workstation. The greybox desk is aligned to the west wall with a compact chair envelope and clearance around its north and east sides. The shallow north lookout uses a rectangular bay with continuous caps. The internal return has full-height collision at player scale, with a broad route around its open east end. The reverse view compresses the corridor, cabinet, and door into one sightline. In play, the west approach and exit face follow the floor plan. The exit sits within the south wall as a sealed metal panel.

The staircase is shifted northeast of the slab so it reads from the entry preview and observation bay. Its landing has a visible gap from the playable floor. Segmented piers, suspended cables, and the angled distant frame are simplified from the hero image. The planet and sky are procedural, with restrained rings and sparse stars. The reference's chipped surfaces, layered construction detail, soft shadows, and atmospheric light shafts are deferred to the vertical slice.

## Runtime choices

- Used React Three Fiber 9 with React 19 and Three.js r182. R3F 9 uses Three's Clock internally. r182 avoids the deprecation warning issued by r183 for that call.
- Used a rectangle-based collision solver and a short inspection ray. The small static floor plan does not need a physics engine. Native pointer lock and shared touch input keep the input stack small. The scene has no Drei or Zustand dependency.
- Escape, focus loss, and pointer-lock loss clear input. Reset restores the original position and view direction while paused. Resume is a separate user gesture.
- The cabinet and the HTML archive use authored placeholder text. The receiver provides a carrier status, and the exit has one locked-state message. The playable environment ends at the Receiver.
- Resolution adapts to the viewport pixel budget. Rendering uses a single cold fill setup and warm practical light without shadow maps or post-processing.

## Milestone 01.1

The original build accepted simultaneous keyboard and mouse events under Chrome pointer lock and supported two active touch pointers. Ubuntu GNOME reported `disable-while-typing=true` on the development laptop. That setting can suppress motion from the paired touchpad before browser input dispatch. The README records the system preference and how to change it. [libinput palm detection](https://wayland.freedesktop.org/libinput/doc/latest/palm-detection.html#disable-while-typing)

The floor bundle follows the reverse view’s sweep around the partition and ends in capped service boxes. Receiver leads feed the box below the desk. The east run emerges at the outside face of the slab below the parapet, while the hero view’s suspended arcs terminate at pier brackets. The sag curves and low-profile floor routes are static geometry in the existing batches.

## Milestone 02

The architecture brief puts visual fidelity before the design bible’s proposed tuning work. The floor plan still governs collision, furniture footprints and inspection ranges. Cast reveals, chamfered caps, companion piers, and tilted suspended frames supply depth without changing the route. The stair uses overlapping wedge treads and extends over 45 m vertically outside the slab. It follows one continuous helix, while the concept depicts interruptions and an irregular landing.

The workstation concentrates geometry and a warm practical light where the visitor can inspect it. Desk props suggest use through technical scribbles, a coffee mug, a headset, and loose components. The lamp, receiver, cabinet and door use subdued enamel, brass and leather tones. Cable centerlines from Milestone 01.1 feed into modeled clamps and service covers.

The planet sits beyond the far piers. One textured annulus replaces separate transparent ring meshes. Clear sightlines, readable silhouettes, and the matching before-and-after views guide the material and lighting decisions. [Visual comparison and measurements](screenshots/milestone-02/README.md)

## Next gate

Milestone 03 can refine the concrete’s surface response, improve contact shadows and atmospheric separation, and calibrate the lamp and orbital silhouettes on the target laptop. Capture integrated-GPU frame times before introducing effects with per-frame cost.

## Milestone 03

Board seams and dripping stains are visible at room scale. The first material capture showed that projecting those seams onto floor slabs created ribbing, so the paving received its own quieter map. A single clipped decal batch grounds the desk, chair, notebook, receiver, archive, cable fittings, and concrete junctions. The CRT trace was widened with derivative-based antialiasing after the first captures showed breakup from across the room.

The lighting pass places cold light above the canyon and keeps warm illumination close to the desktop. Distance fog reduces contrast further from the platform. Medium and High add two depth-tested haze cards in the canyon. Comparison shots supported keeping the shafts soft and distant. Planet cloud bands, a crescent rim and a mutual ring-shadow approximation use finite geometry and depth against the existing piers.

The composition pass moves the title camera back and toward the centre for a single view of the lamp, console, planet and staircase. The eight comparison poses stay fixed. A baked lightwell increases illumination around the observation bay and upper stair. High adds a cached local shadow pass for the lamp and stationary props. [Visual comparisons and measurements](screenshots/milestone-03/README.md)

## Recommended next milestone

Use the Receiver for a short, player-led tuning interaction with owner-approved content, then observe first-time visitors on desktop and touch. Use an extended headful run to check the integrated GPU under sustained heat before adding further rendering effects.

## Milestone 04

The existing receiver face now carries two rotatable controls and a live scope. The same values drive the accessible controls below the console. A coherent amplitude pilot distinguishes the intended transmission from strong interference. Gain changes amplitude and can make a strong signal unusable through clipping. The scope and meter give enough feedback to operate with audio muted.

Recovered IDs are separated from content so future records can add authored memories or project information. The physical exit keeps its locked state. The session restores the original player pose after using the instrument.

## Milestone 04.1

An independent technical review identified inverted counter-clockwise dial rotation, an async audio-toggle race condition during `AudioContext.resume()`, a rounded quality threshold mismatch (`> 70` vs `> 0.71`), loss of the recovered CRT display upon leaving instrument mode, focus loss to `<canvas>` after dragging 3D knobs, and static pre-recovery inspection copy.

Milestone 04.1 corrects both physical knobs to sweep clockwise with increasing values (`2.32 - 4.64 * fraction`), serializes `AudioContext` initialization per session epoch, unifies detector and UI thresholds through shared constants, keeps Transmission 001 rendered on the room CRT after recovery and reload, restores focus to the matching Frequency or Gain slider after knob interaction, and updates receiver and archive cabinet messages upon recovery while keeping the exit sealed.

## Milestone 05

The suspended concrete staircase reuses its existing five `BufferGeometry` flights under a parent group transform when transformed horizontally across the chasm at `(8.5, 4.2, -21.0)`, avoiding duplicate GPU geometry and maintaining >1.4 m clearance from all piers, spans, cables, and distant frames. Conservative frustum checks prevent transformation while either pose could be visible, and occluder-checked anchor projections confirm genuine line-of-sight discovery from the walkable station.

The south exit bulkhead was separated from the static metal batch into `ExitDoor.tsx` so it swings cleanly outward into the new transitional passage along the east wall while preserving the static doorway jambs. A thin procedural water shader plane and optional filtered water/resonance Web Audio cues foreshadow Memory Tide without implementing World 01 or live planar reflections. An accessible Archive action (`Log exterior observation`) and two-step Settings progress reset ensure non-visual completion and clean replayability.

## Milestone 06

The deck and thermal receipt sit at the front of the receiver. The postcard lies beside the existing notebook, the interests board occupies the wall behind the desk, and three small generic cases sit at the cabinet. These positions reuse furniture and wall surfaces while leaving room around the dials. The fixed inspection view keeps physical context, gives larger text its own reading surface, and returns to the same player pose.

The artifact registry separates supplied interests and aspirations from fictional environmental props. The letter is a local development proof with an explicit approval label. Its preview screenshot stays in an ignored local directory. The public archive draws from the same approved records as the public inspection UI. [Editorial status and future links](PERSONAL_CONTENT.md)

## Milestone 07

The production preview showed a blank interval when the main bundle was delayed. It now gives a loading status in the HTML and keeps that status visible during graphics initialization. At a short zoom-equivalent CSS viewport, the bottom-fixed tuner placed Frequency outside the reachable area. The tuner now scrolls within the viewport and keeps the existing control layout. Both cases have browser regression coverage. The station mix now follows the current session phase, so an exploration frame cannot reset the cue mode after artifact inspection starts.

The private handoff uses the production output and includes bundled dependency notices. The Receiver remains the sole world. The proposed transition and world ownership boundary is documented for the next environment. [Private preview](RECEIVER_PREVIEW.md) · [World architecture](WORLD_ARCHITECTURE.md)


## Milestone 07A.1

The revised Gemini concept guides the amber-lit concrete soffit, the cooler paving and canyon layers, and the more conspicuous planet rim, rings and dust. The station keeps its original structure and viewing angles. The planet occupies the existing gap between piers for the opening camera. The concept's right-side planetary placement and illuminated opening beside the desk would require a different sightline or wall opening.

The amber ceiling and wall spill and the turquoise passage bounce are baked into vertex colors on the existing surfaces. The dark end slot has a mist-lit horizon and a matching suggestion of reflected light in the water. The actual passage and its boundary remain as authored. Native multisampling and derivative-softened details keep the frame clean without grain or a fullscreen effects stack. [Matched captures and hardware log](screenshots/milestone-07a.1/README.md)


## Milestone 07A.2

Local CC0 materials add cast pores, vertical form marks, scratched paving, along-grain timber, woven upholstery and restrained enamel wear. The cast albedo combines two source maps to fit the existing joints within one texture. The large surfaces still use vertex tint for broad amber and turquoise spill. The scene assigns separate finishes to exposed hardware, Bakelite, and rubber while retaining the existing meshes and control positions. [Material workflow and QA](MATERIAL_PIPELINE.md)


## Milestone 07A.3

The chair, desk, lamp, functional receiver and cabinet use fitted, original geometry. The Poly Haven Desk Lamp Arm 01 was screened for fit. Its clamp mount and 26,000 triangles made it unsuitable for the existing tabletop and fixed light origin. The local headphone GLB exercises the real import path, with the same placement and shapes authored at lower detail in code as a fallback. Existing materials and the workstation footprint govern the prop work. [Poly Haven candidate](https://polyhaven.com/a/desk_lamp_arm_01) · [Prop workflow](PROP_PIPELINE.md)


## Milestone 07A.4

The exterior celestial vista now lives in modular components under `src/game/rendering/celestial/` (`CosmicSkyDome`, `Starfield`, `GasGiant`, and `celestialTextures`) composed through `Vista.tsx`. Cloud bands are nested inside the same `RING_TILT` transform as the rings so zonal belts stay coplanar with the Cassini and Encke ring divisions, mutual planet-on-ring umbra and ring-on-planet multi-band shadows are evaluated analytically in the shaders, and cosmic dust relies on precomputed periodic RGBA octaves with zero ray marching or fullscreen post-processing.

Lowering scene exponential fog density from `0.018` (`#395867`) to `0.0112` (`#243d4d`) and baking vertical lightwell gradients onto `exterior.distant` preserve silhouette separation across foreground piers, the helical staircase, suspended frames, and distant monoliths without altering geometry or anomaly visibility bounds. Targeted Intel HD Graphics 4400 profiling traced High active-tuning spikes to 20 Hz CPU `ctx.shadowBlur` redraws on the CRT canvas and full-scene React reconciliations riding above High's `1.4× DPR` (`1344 × 840`) MSAA fill rate; replacing `shadowBlur` with a dual-pass stroke and isolating static room geometry in `memo(StationArchitecture)` cut High >50 ms frames by 73% without degrading Low or Medium quality. [Celestial pipeline](CELESTIAL_PIPELINE.md) · [Matched captures and Intel benchmark](screenshots/milestone-07a.4/README.md)


## Milestone 07A.5

Restrained workstation storytelling (`calibration slip`, sharpened pencil, notebook diagram/bookmark, rotated ceramic mug handle, and faint coffee ring in `workstation.ts`, `+340` triangles with no new textures) and subtle concrete dampness/coping weathering in `bakedLighting.ts` complete the inhabited station mood without adding desk clutter or inventing autobiographical facts.

The HTML HUD (`src/style.css`) adopts one unified charcoal, aged cream, warm amber, and CRT phosphor palette with brass borders and subdued diagnostics. Local Photography Mode (`src/game/core/photography.ts` and `CaptureBridge`) hides nonessential HUD chrome and calls `gl.render(scene, camera)` immediately before reading `toBlob` / `toDataURL`, avoiding continuous `preserveDrawingBuffer: true` GPU overhead on Intel HD Graphics 4400 while providing desktop (`P` / Pause, `C`) and touch (`Photo` / Pause) PNG downloads with zero network requests.

In `canyonAudio.ts`, overlapping cues crossfade gently on replacement (`stopCue(true)`) and `close()` awaits a short master fade-out before disconnecting active nodes, while synchronous cancellation (`stopCue(false)`) stays intact on phase/inspection state changes to prevent abrupt clicks without breaking deterministic cue cleanup. Investigation and a 5-minute (`311,314 ms`) sustained Low walkthrough confirmed M07A.4 Medium's `102`-frame spike was a transient scheduling outlier rather than celestial shader cost (`M07A.5` Medium recorded `1` frame `>25 ms` across `2,271` frames; Low sustained `16.7 ms` median/p95 and `3` frames `>25 ms` across `18,672` frames). [Creative Bible 2.0](the-lost-signal-design-bible.md) · [Matched captures and 5-minute Intel benchmark](screenshots/milestone-07a.5/README.md)


## Milestone 08

Extracted world metadata and lazy dynamic imports cleanly (`src/game/worlds/registry.ts`, `types.ts`) inside one persistent `<Canvas>` WebGL 2 context rather than tearing down or stacking multiple WebGL renderers. World scenes code-split separately (`66.62 kB` Receiver chunk, `6.57 kB` Memory Tide chunk) and dispose all world-owned geometries, shader uniforms, `SurfaceLibrary` maps, and audio graphs strictly upon unmount, proving flat GPU allocation counts (`40 / 13` Receiver and `5 / 3` Memory Tide) across 10 consecutive transition cycles.

Placed `portal-memory-tide` as an inspectable threshold at the south end of Receiver's flooded passage (`Enter Memory Tide`, gated strictly by Transmission 001 + Anomaly 001 + open bulkhead) instead of an auto-warp proximity volume so repeated hardware passage-lap benchmarks and visual inspection at the passage sill remain unaffected. All Receiver obstacles and parapets enforce `[-Infinity, Infinity]` vertical spans so jumping cannot bypass sealed geometry while preserving Receiver's exact appearance.

Vertical jump state (`PlayerMotion`) is tracked alongside `Player` rather than mutating legacy `spawn` object shapes directly, keeping horizontal 2D tests compatible while executing substepped Velocity Verlet gravity (`9.81 m/s²`), `3.2 m/s` jumping, `0.24 m` step risers, `ceilingClearanceY`, and out-of-bounds recovery. `resetProgress` invokes both `clearProgressStorage` and `clearWorldProgress` so transmissions, anomalies, artifacts, and multi-world checkpoints clear atomically regardless of which world is active. [Movement system](MOVEMENT_SYSTEM.md) · [World architecture](WORLD_ARCHITECTURE.md) · [M08 evidence and 10-cycle telemetry](screenshots/milestone-08/README.md)


## Milestone 09

Reconciled `concept-art/memory-tide/04-floor-plan.png` cleanly with M08's continuous zero-jump route into the cohesive `40 × 48 m` sandstone courtyard (`layout.ts`), enforcing `0.18 m` stair risers (`<= 0.24 m` step cap) throughout North arrival, central Pavilion `1F -> 2F`, stepping stones, East gathering alcove, and South departure terraces while isolating `0.40 m` sheer plinths cleanly off the main path. Replaced plain blockout meshes with an instanced 9-module carved sandstone kit (`kit.ts`, `buildCourtyard.ts`), seamless pre-generated WebP stone sets (`scripts/materials/generate-sandstone.py`), and Low LOD simplifications (`33.2k` vs `76.0k` tris).

Implemented shallow courtyard water (`WATER_Y = 0.12 m`) via an asymmetric mirrored camera planar reflection render target (`256 / 512 / 896` px long edge; half-rate updates on Low), `gl.clippingPlanes`, a static `256²` basin depth mask (`tDepth`), Beer-Lambert shallow stone tinting, Schlick Fresnel, `(prefers-reduced-motion: reduce)`-gated surface micro-waves, and fixed `THREE.Vector4[8]` uniform rings driven simultaneously by basin footsteps and `PaperBoat.tsx` wakes. Fixed linear-vs-sRGB vertex tinting inside `kit.ts`, extended `useGame.ts` inspectable routing so non-Receiver courtyard thresholds display their own atmospheric cues instead of Receiver fallback messages, narrowed `.debug` under `@media (max-width: 620px)` to prevent mobile Pause overlap, and preserved World 00 intact. [Memory Tide design](MEMORY_TIDE_DESIGN.md) · [Water rendering](WATER_RENDERING.md) · [M09 evidence & benchmarks](screenshots/milestone-09/README.md)

### 2026-12-09 (Milestone 09.1) — Walk-through atmospheric thresholds, sculpted courtyard refinement, and lifecycle hardening

Replaced the persistent `.transition-card` scrim during short loads with a tone-mapped `.transition-veil` (`warm-emergence` / `cool-descent`), deferred loading cards beyond `550 ms` (`>550 ms` + `role="alert"` failures preserved), added bidirectional `walkZone` crossing (`receiver` `z >= 9.65`, `memory-tide` `z <= -21.70`) alongside `KeyE`/touch prompts, and added `world.preload(detailed)` + cached `Image.decode()` in `surfaceLibrary.ts`. Audited `vite dev` transitions and eliminated `InstancedMesh` bounding-sphere/culling races, unguarded `WaterBasin` GL target/clip/shadow state, `SkyDome` draw-order inversion, and post-paint `PlayerView` sync; positioned the North return vestibule panel at `z = -22.58` forward of `perimeterWalls` so exterior sandstone never bleeds inside the return doorway; trimmed `detailed` pillar radial segments (`8 -> 6`) and *kangura* `curveSegments` (`4 -> 2`) to bring Medium/High down from `140.5k` to `113.4k` tris (restoring `High` `33.4 ms` p95 and keeping `Low` at `16.7 ms` median / `16.7 ms` p95); narrowed mobile `.debug` width (`calc(100vw - 13.4rem)`) so `[Photo]` and `[Pause]` stay unobstructed; and updated `receiver.spec.ts` south corridor walk hold (`1200 -> 250 ms`) and `multi-world.spec.ts` cold-reload slow-load test to align accurately with walk-through portals without relaxing assertions. [M09.1 evidence & benchmarks](screenshots/milestone-09a/README.md)

### 2026-12-11 (Milestone 09.1.1) — Stairwell headroom, finite floor-underside ceiling clamp, and grounded chhatris

Converted `addRoofCornice` (`src/game/worlds/memoryTide/kit.ts`) from full-span plates into hollow 4-sided perimeter cornice rings so 2F pavilion stairwell openings stay physically open (`[2.15..3.45, -2.84..+2.60]`), split 2F flagstones cleanly around the opening, added a U-shaped 2F stairwell guardrail (`X = 1.98 / 3.62`, `Z = 2.55`), and extended `ceilingClearanceY` (`src/game/core/collision.ts`, `player.ts`) to check finite `world.floors` `minY` bounds (`3.28 m`) identically to `world.ceilings` without altering Receiver floors. Repositioned the floating SW/SE corner *chhatris* onto the supported South Departure Gateway roof (`[-4.2, 5.42, 18.4]` and `[+4.2, 5.42, 18.4]`), seated East/West colonnade roofs flush on capitals (`4.76 m`), and grounded the distant `Z = 58` *chhatri* on a solid `5.4 × 5.3 × 5.4 m` sandstone tower (`src/game/worlds/memoryTide/buildCourtyard.ts`). [M09.1.1 hotfix evidence](screenshots/milestone-09a-hotfix/README.md)

### 2026-12-11 (Milestone 10) — Cold Storage alpine terrain, snow atmosphere, and seated overlook

Implemented World 02 (`cold-storage`) reusing existing CC0 concrete, paving, timber, and enamel textures plus a deterministic `128²` frost-border `CanvasTexture` and baked vertex-color ridged-FBM mountain terrain (`MountainTerrain.tsx`), keeping Low/Standard Intel HD Graphics 4400 frame pacing at `16.7 ms` median / `16.7 ms` p95 with zero frames `>25 ms`. Separated frosted glass collision (`coldStorageObstacles`) from opaque `coldStorageWallBoxes` so warm interior archive lighting remains visible through the 6-pane terrace windows, anchored all cantilevered decks and the `18 × 0.18 m` exterior staircase on cliff piers and continuous foundations (`buildFacility.ts`, `layout.ts`), and added lightweight `SeatView` support in `useGame.ts` / `WorldCanvas.tsx` / `App.tsx` for indefinite seated valley observation (`Stand up` via `E`, `Esc`, or touch). Updated `memoryTide/world.ts` (`portal-cold-storage`) from a placeholder notice to an active bidirectional threshold into `cold-storage` while keeping `The Anomaly Threshold` as a non-playable preview until M11. [Cold Storage design](COLD_STORAGE_DESIGN.md) · [M10 evidence & benchmarks](screenshots/milestone-10/README.md)

### 2026-12-11 (Milestone 10A.1) — Alpine landscape, clustered conifer groves, snow fillets, and blue-hour depth

Replaced the single distant terrain patch and isolated snow ellipsoids from `4d9a143` with a 3-layer ridged-FBM alpine range (`nearCliff`, `midMountains`, and front-tapered `farPeaks` in `MountainTerrain.tsx`) backed by a `128²` mineral/strata detail texture, lifted shadow-snow and slate-rock readability via NW fill + SE alpenglow lighting (`ColdStorage.tsx`), grouped 3-tier snow-dusted conifers into 10 slope-filtered valley groves, grounded the opposite-cliff research outpost + dual-cable tramway + 2 gondolas on a carved `7.5 m` ridge shelf, and replaced smooth terrace snow mounds with irregular wind-drifted snow fillets (`addSnowFillet` in `buildFacility.ts`). Sustained 5-minute Low-quality verification (`300,008 ms`, `18,002` frames) maintained `16.7 ms` median / `16.7 ms` p95 with zero frames exceeding `25 ms`. [M10A.1 evidence & benchmarks](screenshots/milestone-10a.1/README.md)

### 2026-12-11 (Milestone 10A.1R) — High exterior production and two hardware targets

Adopted the RTX 5060 Laptop GPU as the primary High visual target and retained Intel HD 4400 for Low compatibility. Sculpted the east skyline around the reachable terrace frame while preserving the facility plan, the lower overlook and the existing world connections. Attached fog to the scene, layered High valley haze into the terrain shader, and corrected prop grounding against the rendered triangles. Reused local materials and static shadow infrastructure. [Permanent targets](TECHNICAL_PLAN.md#production-hardware-targets) · [Review captures and benchmark](screenshots/milestone-10a.1r/README.md)

### 2026-12-11 (Milestone 10A.2) — Archive interior and working restoration

Kept the surveyed room plan and moved visual emphasis to the recovery deck, illuminated window desk and music corner. The fixed furniture footprints limit placing all three elements in one view as in the concept. Grouped original, fitted models into the existing material batches with a shared label atlas. Chose one short inspect-and-start sequence with physical feedback and the inherited discovery ID. [Design](COLD_STORAGE_DESIGN.md) · [Evidence](screenshots/milestone-10a.2/README.md)

### M10A.2.1 — Cold Storage structural repair

Surveyed the actual floor outline at 9006ce5. Moved the stair rails onto the treads, extended the tread bottoms to their stringers, seated posts at individual tread heights and traced the inset west dogleg and north walk edge to the tunnel. Collision follows the same runs. Clamp final terrain samples within one mesh cell of the facility pads after High sculpting to prevent coarse triangles crossing the floors. No owner defect coordinates were available. Checked plate footprints, deck clearances, both traversal directions and jump barriers in the Cold Storage suite.

### M11.1 · Residential street for artistic review

The new milestone authorizes an isolated World 03 slice. Kept the M10A.2.1 departure and save boundary in place. The owner-supplied hero is a PNG. Used all four references for continuity and restricted construction to the residential lane and a shopping corner visible beyond the chain. The first four lots established scale and reflected light before extending to twelve. The road stays straight for this survey. [First and final comparisons](screenshots/milestone-11.1/README.md)

Chose baked local vertex lighting, projected contact patches and an unlit rendering pass for static architecture. A cached directional shadow could supply a moon shadow but would miss the multiple door and pole sources. Per-source shadow maps and screen-space occlusion would add passes to the mirrored view. Retained detailed planar reflections on both detailed presets and analytic highlights on Low. Deferred Omen judgments and all supernatural mechanics.

### M11.2 · The Other Lives

The approved residential route continues 57 m north from its former chain to a closed station shutter. Preserve the original spawn. The C shortcut is local to the preview. The meal and sea occupy opposite upper floors, with a longer sightline to the dining table than in the concept. The reading room sits down the west alley to keep the strongest contradiction optional.

The [two-angle experiment](ALTERNATE_REALITY_RENDERING.md) supported ordinary depth-tested rooms. This avoids a separate texture and camera per pane. The tradeoff is finite depth and a need for enclosed, unused space behind each opening.

The normal progress loader filters unregistered worlds. Store stable discovery IDs under `worldDiscoveries.anomaly` in `lost-signal:anomaly-preview:v1` and display only inspected entries on the preview menu. Production saves remain untouched. At world registration, explicitly decide how to import the preview entries. No automatic migration or gate is active.

### M11.3 · Amasumi

After two Chrome round trips and 10–120 Hz prototype tests, checkpoint `1cbc8b5` established a single continuous quarter turn. The bending railway can use a local coordinate chart with the existing solver. Introducing a general physics engine or handing the player between rotated slabs would add unnecessary transitions and recovery states.

The approved image places a foreground shelter and a steep railway behind ordinary homes. The walk uses a level ticket hall and one accessible platform. Omitting the footbridge and stair flights keeps the central line open through the bend. Continuous low-profile guards protect both edges and the mast row moves outward to preserve the view of the rails. Local rain and analytic reflections follow the deck. Only the street retains a planar mirror. The far shutter is sealed. [Comparison and limitations](screenshots/milestone-11.3/README.md)

### M11.4 · Beyond the Coordinates

Continued from synchronized station commit 44caecd with the original 1cbc8b5 prototype in its history. Checkpoint 7f34088 preserves the connected walk and first reveal. The station gate replaces the upper shutter. Two convex turns keep the path reversible without requiring jumps. The approved image suggests many routes. We keep the bridges and stairs outside the guards so the central path stays legible. The composition favours the right shelter and a narrow warm opening between suspended streets. The city is finite and the distant windows repeat.

Four nearby rooms share their original archive records. A position-driven score leaves room to stop and return. There is no unlock condition. The etched dial marks a closed destination. The crossing remains exclusive to the development preview. [Evidence](screenshots/milestone-11.4/README.md)

### M11.5 · Production chapter

Baseline 89de25b walked on Low from the residential arrival to the end barrier without shortcuts. The largest functional gap was the isolated preview. The sweep found the main collision lane continuous. The strongest visual issues were the window figures and shallow sea, almost uniform road sheen, and limited negative space in the crossing. The commercial overlap yielded the highest sampled draw count at 101 calls on the baseline walk.

Checkpoint 957cf22 records the verified bidirectional tunnel and production save integration. The art pass retains supported routes, original texture sources and room groups. It uses smaller and less saturated seated silhouettes, a directional ocean shader behind physical returns, a widened view toward the warm horizon, and fewer overlapping bridge and apartment runs. The sealed wall has an optional Archive entry. Its inspection carries no progression dependency.

### M12.1 · The Singularity observatory

Started from verified commit `b430cca89dc9a7a26f6bcb38667aaf161284774f`. Checkpoint `2ceff63` introduces the isolated celestial lab and documents the analytical renderer. Checkpoint `02738d2` establishes the observatory shell, kit, circulation, bench, instruments and closed door faces.

The concept’s wrapping outer window is adapted into a bowed north panorama with repeatable longitudinal ribs and two scenic side galleries. The enclosed south arrival and dial screen stage the vista through normal walking. Three west apertures identify future experiments and a closed east aperture marks the Event Horizon Walk. The black hole uses an authored world-space ray remap and procedural disk atlas. No concept image supplies pixels to the renderer. The colour and exposure prioritize the atmosphere of the hall.

The preview remains outside the registered worlds and save IDs. M12.2–M12.5 integration, experiment mechanics, walk and Void require their own scope. High remains an Omen playtest target. [Evidence and concept comparison](screenshots/milestone-12.1/README.md)

### M12.1A · Observatory artistic refinement

Baseline `d84c674` was preserved in matched native Chrome plates. The glazing bows to the same perimeter and the hall, chamber doors, benches, instruments and traversal remain on the same coordinates. A stepped architectural section, quieter ivory/champagne materials and baked light gradients give the gallery depth while preserving its scenic status. The arrival screen has one full instrument face on each side.

Thin raised floor trim lost coverage at grazing distances, with some coincident trim pieces near intersections. A single anisotropically filtered atlas now combines the same astronomical plan and contact shading. We revised the stone grain after a first render showed excessive repetition across large surfaces. The lens remains anchored in the same space and renderer, with a higher centre, a wider apparent radius and clearer grazing illumination. Owner review is pending. [Matched plates, video and measurements](screenshots/milestone-12.1a/README.md)

## M12.2 · Laboratory sightlines and preview state

Preserve the three west door axes without teleporting the observer or duplicating the black hole. Open a north-facing clock gallery, a narrower axial optical lab and a wider west-facing pendulum hall. The shared fixed sky takes priority over repeating the identical backdrop in the three Gemini compositions. Use adjacent safety drums so physical paths never have to collide to compare them. Keep illustrative orbits independent of the stationary clock.

Keep the production registry and progress allowlist intact. The preview follows the worldDiscoveries shape under a separate versioned key. Archive enrolment comes only from a deliberate anomaly inspection. The fictional recorder may show an impossible value or copy an existing trace into its own small display. It cannot write into simulation state. Keep the Event Horizon Walk sealed.

## M12.3 · East door and final transit

Start from 7a48156. Leave the western scientific rooms, their optional Archive and the production world registry alone. The early 107 m prototype returned too far west. Its hall intersected the sightline from the original panorama to the fixed lens. Extend the tangent and reduce the bend radius, placing the far hall east of the original central view. The resulting 120.12 m route gives both a long axial view and a changing view across the curve. The black hole becomes prominent on the bend. This delays the simultaneous bridge and disk framing in the first painting.

The hall uses an axial gallery with pierced webs, a segmented luminous vault and a stepped dark recess. A transit telescope rotates inside the fixed bearing ring. The late dial and floor engravings overrun their divisions without affecting the models or moving the camera. Deliberate activation stops in the same hall and is repeatable. No production or M13 transition is registered. [Review evidence](screenshots/milestone-12.3/README.md)

## M12.4 · Production integration and asset replacement

Keep the Anomaly dial and the matching ivory arrival dial as explicit close-range crossings. Loading the destination preserves a return anchor near each dial. The overt threshold veil conceals the chart-to-world change of basis and the renderer switch. The longer approach reading is still an optional fictional record. A completed crossing also records the dial within the same save update.

Put the observatory simulations and score behind a lazy visit definition. Reuse the existing desktop and touch shell, the versioned world save and the shared Archive. Copy preview observations once using their existing IDs. Ship the transit's readiness message as a reversible local interaction. Keep the scene procedural and use its ring transforms as the contract for the optional local Blender exports.

[Verification](screenshots/milestone-12.4/README.md)
