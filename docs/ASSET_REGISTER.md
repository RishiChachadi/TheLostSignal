# Asset register

| Asset | Source | Use and provenance |
| --- | --- | --- |
| `concept-art/00-original-concept.png` | Original file supplied in the repository | Visual reference for the station and exterior. No runtime use |
| `concept-art/01-human-scale.png` | Original file supplied in the repository | Human-scale and lighting reference. No runtime use |
| `concept-art/02-hero-view.png` | Original file supplied in the repository | Original hero view for architectural continuity. No runtime use |
| `concept-art/03-reverse-view.png` | Original file supplied in the repository | Secondary architectural reference. No runtime use |
| `concept-art/04-floor-plan.png` | Original file supplied in the repository | Primary layout reference. No runtime use |
| `concept-art/receiver-revised-gemini-concept.png` | Revised Gemini concept supplied by the owner | Primary reference for M07A.1 color, lighting and atmosphere. No runtime use |
| Station concrete and exit | Original procedural geometry in `src/game/worlds/receiver/buildRoom.ts` | Cast slabs, formwork seams, corridor fittings and a sealed bulkhead |
| Piers, distant frames and helical stair | Original procedural geometry in `src/game/worlds/receiver/exterior.ts` | Layered sections and wedge treads merged into cullable groups |
| Workstation, chair and archive | Original project geometry | See the M07A.3 prop inventory below |
| Receiver leads, cable bundles and mount hardware | Original procedural curves in `src/game/worlds/receiver/cables.ts` | Static tubes, floor clamps, feedthrough covers and pier mounts |
| Receiver surface maps | Five locally shipped CC0 sets, plus one blended albedo source from Poly Haven | Concrete, paving, timber, upholstery and enamel. See the material inventory below |
| Contact occlusion | Original procedural decals in `src/game/worlds/receiver/ContactShadows.tsx` | One merged batch and a shared 64 × 64 linear falloff texture |
| CRT phosphor | Original shader in `src/game/worlds/receiver/CathodeScreen.tsx` | Idle shader and an on-demand canvas for live samples and recovered text |
| Sky, stars, planet and rings | Original procedural geometry, textures and shaders in `src/game/rendering/celestial/` via `src/game/rendering/Vista.tsx` | 1024 × 512 seamless gas-giant cloud/relief map, 512 × 256 seamless RGBA cosmic dust map, 2,400 seeded spectral star points, 1.042 × R exosphere shell and a 512 × 2 linear radial ring map ([Celestial pipeline](CELESTIAL_PIPELINE.md)) |
| Lightwell and canyon haze | Authored vertex-color grading (`pier`, `stair`, `distant`), lights and gradient cards | Static room/exterior grading, `#243d4d` depth fog (`0.0112`), and three world-space `CanyonHaze` shafts on Medium/High |
| Receiver dials and markings | Original machined profiles and canvas lettering in `InstrumentFace.tsx` | Physical frequency and gain controls with a lock indicator |
| Radio sound | Web Audio synthesis in `src/game/signal/radioAudio.ts` | Seeded filtered noise, a quiet monitor carrier and an acquisition tone |
| Canyon & passage sound | Web Audio synthesis in `src/game/signal/canyonAudio.ts` | Structural resonance cue and filtered distant water ambience |
| Electrical hum, concrete steps, paper, card shuffle and shoreline ambience | Original Web Audio synthesis in `src/game/signal/canyonAudio.ts` | Quiet station oscillator and shaped envelopes over the existing filtered noise buffer |
| Receiver personal props and shoreline illustration | Original primitives in `personalProps.ts` and CSS in `src/style.css` | Static deck, postcard, catalogue cases, pinboard and receipt. Shoreline art depicts an unspecified place |
| Artifact inspection print and card faces | Original HTML and CSS | Generic suit glyphs, system typography, paper treatments, pawn and telemetry motifs |
| Public artifact records | Supplied personal facts and fictional copy in `src/content/artifacts.ts` | Editable content with explicit publication state. The draft letter and its folded prop appear in local development only |
| Exit bulkhead & water plane | Procedural geometry and water shader in `src/game/worlds/receiver/ExitDoor.tsx` | Animated door leaf, lock indicator, shallow water sheen and a procedural glow behind the original end slot |
| Transmission 001 | User-supplied official text in `src/game/signal/transmissions.ts` | In-world CRT record and HTML archive entry |
| Anomaly 001 | Authored state machine and entry in `src/game/anomalies/anomaly.ts` | Observation-gated staircase transformation and archive record |
| Signal favicon | Original waveform drawn for this milestone in `public/signal.png` | Local 64 × 64 PNG |
| Personal artifact QA captures | Chromium screenshots of the playable Receiver | Public and touch views under `docs/screenshots/milestone-06/`. Pending letter capture is local only |
| Typography | System font stacks | No downloaded fonts |
| Development captures | Chromium screenshots of the procedural Receiver | Baseline and final QA imagery under `docs/screenshots/milestone-02/` |
| Cinematic comparison captures | Chromium screenshots of the procedural Receiver | Eight matching views and material, atmosphere, and final QA panels under `docs/screenshots/milestone-03/` |

The source references are preserved in place. Their original licensing is undocumented in the repository. Runtime art draws from the procedural sources above and the CC0 surface inventory below. Runtime code dependencies and their versions are recorded in the npm lockfile and retain their upstream licenses.

## M07A.2 imported surface inventory

The original-resolution column lists the provider's largest available maps and the actual JPG input used to prepare the WebP files. Sizes below describe decoded RGBA8 GPU storage with full mip chains. Low fetches the albedo maps of a fresh world. Medium and High also fetch the detail maps. [Poly Haven CC0 licence](https://polyhaven.com/license)

| Asset | Creator | Largest source / input | Shipped maps | Receiver usage | Approx. MiB Low / detailed |
| --- | --- | --- | --- | --- | --- |
| [Rough Concrete](https://polyhaven.com/a/rough_concrete) | Dimitrios Savva | 8K / 1024² | 1024² albedo, 512² GL normal, 256² roughness | Workstation wall, parapets, passage, piers, both staircase poses | 5.33 / 7.00 |
| [Concrete](https://polyhaven.com/a/concrete) | Rob Tuytel | 8K / 1024² | Diffuse contribution to the shared cast albedo | Directional formwork and mineral streaks | Shared with Rough Concrete |
| [Concrete Floor Worn 001](https://polyhaven.com/a/concrete_floor_worn_001) | Dimitrios Savva, Rico Cilliers | 16K / 1024² | 1024² albedo, 512² GL normal, 256² roughness | Slab paving and dry passage threshold | 5.33 / 7.00 |
| [Dark Wood](https://polyhaven.com/a/dark_wood) | Dario Barresi, Dimitrios Savva, Rico Cilliers | 8K / 1024² | 512² albedo and GL normal, 256² roughness | Desk faces and board-lined soffit | 1.33 / 3.00 |
| [Fabric Pattern 05](https://polyhaven.com/a/fabric_pattern_05) | Rob Tuytel | 8K / 1024² | 512² albedo from Col 03, 256² GL normal | Muted ochre upholstery and darker back lining | 1.33 / 1.67 |
| [Green Metal Rust](https://polyhaven.com/a/green_metal_rust) | Rob Tuytel | 8K / 1024² | 512² albedo, 256² GL normal and roughness | Painted receiver case, lamp, cabinet and bulkhead | 1.33 / 2.00 |

All source sets are CC0 and each map is served with the local build. The receipt, personal artifacts and their publishing rules continue to use the existing content registry. The source textures and conversion parameters are recorded in the [material pipeline](MATERIAL_PIPELINE.md).

## M07A.3 prop inventory

The project authored each prop geometry below. The headphones are imported from the project's own standalone GLB. The procedural sources and their derivatives use the repository's distribution terms. The inherited photographic maps retain their individual CC0 licences as listed above.

| Prop | Origin | Triangles | Finish and texture use | Separate shipped file |
| --- | --- | ---: | --- | --- |
| Swivel chair | [Original chair model](../src/game/worlds/receiver/chairGeometry.ts) | 3,840 | Shared 512² upholstery albedo and 256² normal, shared enamel on the base, scalar metal and rubber | Part of room code |
| Wooden desk | [Original workstation model](../src/game/worlds/receiver/workstation.ts) | 1,700 | Shared 512² timber albedo and normal and 256² roughness, scalar handle finishes | Part of room code |
| Articulated lamp | [Original workstation model](../src/game/worlds/receiver/workstation.ts) | 2,476 | Shared 512² enamel albedo and 256² detail; scalar rim and bulb | Part of room code |
| Vintage headphones | [Original model and fallback](../src/game/worlds/receiver/headphoneGeometry.ts) · [GLB exporter](../scripts/props/export-headphones.ts) | 2,338 / 1,128 fallback | Three finish slots using geometry colors. Shared scalar rubber, Bakelite and metal | [Receiver headphones GLB](../src/assets/props/receiver-headphones.glb), 87,220 bytes |
| Functional receiver | [Original chassis](../src/game/worlds/receiver/workstation.ts) · [Physical panel](../src/game/worlds/receiver/InstrumentFace.tsx) | 4,386 | Shared enamel, scalar hardware and plastics. Existing CRT and printed canvas labels | Part of room code |
| Archive cabinet | [Original cabinet](../src/game/worlds/receiver/workstation.ts) | 3,624 | Shared enamel, scalar pulls, and colored shelf content | Part of room code |
| Mug, notebook and desk objects | [Original workstation objects](../src/game/worlds/receiver/workstation.ts) | 1,896 | Vertex colors and scalar fittings | Part of room code |
| Personal props | [Original personal prop geometry](../src/game/worlds/receiver/personalProps.ts) | 1,292 in production | Vertex colors. Shared author-approved content | Part of room code |

The GLB uses 82,888 bytes of decoded vertex and index data and contains no images. Existing WebP dimensions and the estimated material texture memory remain at the M07A.2 budget. The carved knob meshes and dial markings are counted in the receiver figure. [Acquisition and authoring workflow](PROP_PIPELINE.md)

## M07A.5 final integration additions

Milestone 07A.5 freezes World 00 with zero new downloaded textures, fonts, or external assets:

| Addition | Source | Overhead / provenance | Use |
| --- | --- | --- | --- |
| Lived-in workstation storytelling details | Procedural primitives in `src/game/worlds/receiver/workstation.ts` | `+340` static triangles (`hero` view `58,340 -> 58,680`), vertex colors only | Calibration slip beside the mug, sharpened pencil + brass ferrule, notebook margin diagram/bookmark, rotated mug handle, faint coffee ring |
| Architectural concrete patina | Vertex shading in `src/game/worlds/receiver/bakedLighting.ts` | `0` extra draw calls or textures | Subtle lower-slab dampness (`y < 0.42`) and parapet coping weathering (`0.55 <= y <= 0.96`) |
| Station UI & local Photography Mode | CSS tokens (`src/style.css`) and local render-on-demand capture (`src/game/core/photography.ts`) | Zero network calls; keeps `preserveDrawingBuffer: false` | Charcoal/amber/phosphor-green station HUD and client-side PNG download (`the-lost-signal-YYYYMMDD-HHMMSS.png`) |

## M09 / M09.1 Memory Tide assets & modular stone kit

All World 01 assets are procedural and bundled locally with zero external downloads or runtime generation overhead:

| Asset / Kit | Origin | Resolution / Geometry | Payload / Use | Provenance |
| --- | --- | --- | --- | --- |
| Sandstone masonry maps (`sandstone-{albedo,normal,roughness}.webp`) | [Procedural sandstone generator](../scripts/materials/generate-sandstone.py) | `512²` albedo (`39.06 kB`), GL normal (`206.95 kB`), roughness (`23.18 kB`) | Weather-varied sandstone courses, columns, ghats, friezes, eaves (`2.1 × 1.65 m` staggered projection) | Original project asset |
| Flagstone paving maps (`flagstone-{albedo,normal,roughness}.webp`) | [Procedural sandstone generator](../scripts/materials/generate-sandstone.py) | `512²` albedo (`20.79 kB`), GL normal (`122.93 kB`), roughness (`13.68 kB`) | Submerged basin paving (`0.00 m`), courtyard terraces, pavilion decks (`2.5 × 2.5 m` projection) | Original project asset |
| Relief ornament maps (`ornament-{albedo,normal,roughness}.webp`) | [Procedural sandstone generator](../scripts/materials/generate-sandstone.py) | `512²` albedo (`15.46 kB`), GL normal (`55.03 kB`), roughness (`11.85 kB`) | High-relief carved friezes and rosette panels (`2.2 × 0.55 m` projection) | Original project asset |
| Modular sandstone kit (`01`–`09`), contact shadows, thresholds & alcove props | [kit.ts](../src/game/worlds/memoryTide/kit.ts) · [buildCourtyard.ts](../src/game/worlds/memoryTide/buildCourtyard.ts) | Low `41.7k` tris / Medium & High `113.4k` tris across `14–16` draw calls | Sculpted *kumbha*-base & *madal*-bracket pillars (`44`), vase balusters (`LatheGeometry`), scalloped *kangura* parapet merlons, recessed concrete/frost thresholds, baked contact-shadow pads, `22` sedge tufts, teapot/unmatched *kulhads*/pebble cairn/notebook/lantern | Original project asset |
| Origami Paper Boat | [PaperBoat.tsx](../src/game/worlds/memoryTide/PaperBoat.tsx) | Folded hull & triangular sail silhouette | Interactive launchable courtyard prop & wake ripple emitter | Original project asset |

## M10 Cold Storage assets & terrain/snow modules

World 02 reuses existing local CC0 concrete, paving, timber, and enamel WebP sets (`cast-*`, `paving-*`, `timber-*`, `enamel-*`) with zero extra texture downloads, pairing them with deterministic CPU-synthesized meshes and a `128 × 128` frost window alpha mask:

| Asset / Kit | Origin | Resolution / Geometry | Payload / Use | Provenance |
| --- | --- | --- | --- | --- |
| Ridged Alpine Terrain & Valley Groves | [MountainTerrain.tsx](../src/game/worlds/coldStorage/MountainTerrain.tsx) | `3` terrain layers + `128²` mineral `CanvasTexture` + `1` conifer `InstancedMesh` (`110`/`190`/`260`) + grounded outpost & dual-cable tramway | Exposed slate rock, readable shadow snow, alpenglow ridges, valley mist, 3-tier snow-dusted spruce groves, distant research outpost + 2 gondolas | Original project asset |
| Facility Architecture & Props | [buildFacility.ts](../src/game/worlds/coldStorage/buildFacility.ts) | Low `18,648` tris / Standard `32,712` tris / High `33,812` tris total scene | Concrete piers/walls, timber soffit, 6-pane frosted windows, pipe railings, 18-step cliff stair, restoration bench, reel-to-reel tape deck, acoustic guitar, work desk, frozen vault shelves, wooden overlook bench, snow drifts | Original project asset |
| Frost Window Mask & Snow Particles | [coldStorageMaterials.ts](../src/game/worlds/coldStorage/coldStorageMaterials.ts) · [SnowSystem.tsx](../src/game/worlds/coldStorage/SnowSystem.tsx) | `128²` procedural `CanvasTexture` + `160`/`300`/`450` `THREE.Points` | Perimeter ice-crystal window frost and interior-masked falling snow | Original project asset |
| Blue-Hour Twilight Sky | [BlueHourSky.tsx](../src/game/worlds/coldStorage/BlueHourSky.tsx) | Single `BackSide` `SphereGeometry` shader | Twilight zenith, lavender-pink horizon dusk, cirrus wisps, zenith stars | Original project asset |

## Receiver preview distribution

Runtime visuals and sounds come from the local procedural and CC0 sources in this register. The build contains no concept reference images, entertainment artwork or recordings, or downloaded fonts. Keep the concept files in the source workspace while their original licensing is undocumented.

The production output includes Vite's notices for bundled dependencies and the tagged React Three Fiber MIT notice. Fiber's installed package declares MIT and omits the standalone terms, so the build carries the grant as a local text file. Keep both notice files with any private copy of the build. [React Three Fiber 9.8.2 license](https://github.com/pmndrs/react-three-fiber/blob/v9.8.2/LICENSE)

## Cold Storage M10A.1R exterior

| Asset | Provenance | Runtime resource |
| --- | --- | --- |
| Cold Storage concepts | Owner-approved Gemini hero, interior, reverse exterior, plan and kit | Reference only |
| Sculpted alpine height fields, conifer whorls, outpost, tram, snow fillets, structural foundations and caged lamps | Original project geometry, derived from the M10A.1 procedural scene | Local geometry generated per preset. High adds one branch mesh instanced throughout the valley |
| Mineral texture and frost border | Deterministic generation in `MountainTerrain.tsx` and `coldStorageMaterials.ts` | Mineral RGBA8 approximately 64 KiB at 128² on Low/Standard or 341 KiB including mipmaps at 256² on High. Frost texture approximately 64 KiB |
| Concrete, paving, wood and enamel | Existing Poly Haven CC0 WebP derivatives, see material inventory above | Existing albedo on Low. Same normal and roughness derivatives on Standard/High |
| Selected imported candidates | See [exterior asset screening](screenshots/milestone-10a.1r/README.md#asset-and-rendering-decisions) | Zero additional external asset bytes in this milestone |

## Cold Storage M10A.2 archive interior

The models, markings and recordings are original project work. The approved Gemini images remain visual references. All new parts are generated locally from `archiveModels.ts` and `RestorationHardware.tsx`. Worn wood, enamel and concrete reuse the existing CC0 derivatives and finish settings. This pass imports no third-party models, image files or audio recordings.

| Prop or assembly | Low triangles | Standard / High triangles | Authoring and texture use |
| --- | ---: | ---: | --- |
| Vintage tape deck with both reels | 1,154 | 1,958 | Bevelled cabinet, spoked reels, VU faces, transport controls, tape guides and metal fasteners. The restoration copy animates the same reel design and adds a small frost overlay and status lamp. |
| Fitted desk | 564 | 564 | Timber apron, legs, bevelled top and drawers with metal pulls. Restoration and archive versions are sized to their existing footprints. |
| Articulated lamp | 328 | 344 | Paired arms, hinge pins, spun shade and a separate emitter. |
| Guitar, amplifier and score | 2,428 | 2,668 | Extruded Bézier soundbox, binding, bridge, six strings and tuners, amp grill and annotated score. |
| Representative archive rack | 1,870 | 2,350 | Folded steel frame and varied folders and cartons with lid seams, handles and labels. Fill counts vary by bay. |
| Representative vault rack | 2,744 | 3,224 | Gasketed lidded record containers with frost bands, inventory plates and heavier hardware. |
| Remaining chair, mugs, notebook, electronics, conduits and fixtures | Included in totals below | Included in totals below | Original ganged and bevelled meshes, hand-drawn board traces, ceramic shell, and room fixtures. |

The archive models and moving reels submit 21,382 / 25,818 / 25,878 triangles before the separate status lamp and frost overlay. These are authored mesh totals. The performance report gives submitted scene counts from the same camera. The new 512² sRGB labels atlas uses about 1.33 MiB of RGBA8 storage with mipmaps and zero compressed asset transfer. The inherited frost mask remains 128². Reels, windows, lamp emitters and labels each use a shared finish within their respective geometry batches. The Web Audio tape, creak and guitar cues are synthesized locally in `canyonAudio.ts`. The playable recovery fragment is a separate 27,034-byte Ogg Opus file, 10.85 seconds of mono audio synthesized by `scripts/cold-storage/make-take-04.py`. It is fetched only on request from the Archive and ships under the project’s terms. [Measured render costs](screenshots/milestone-10a.2/README.md#intel-hd-graphics-4400)

## M11.1 · Anomaly residential preview

All of these resources stay behind the Vite development entry. None of the four owner concept PNGs are sampled at runtime. Their redistribution rights are unspecified. Reference originals remain untouched.

| Resource | Origin and processing | Cost |
| --- | --- | --- |
| Asphalt | Rob Tuytel, [Asphalt 02](https://polyhaven.com/a/asphalt_02), [CC0](https://polyhaven.com/license), no attribution required. Verified source JPGs against the [file manifest](https://api.polyhaven.com/files/asphalt_02). Pillow WebP quality 92 at 1024², Low colour resized to 512² at quality 87. | Low 94,666 B, about 1.33 MiB decoded with mips. Detailed colour 553,768 B, normal 539,202 B and roughness 427,426 B, about 16 MiB decoded with mips. |
| Cast and timber | Existing M07A.2 CC0 albedo derivatives above. Cast also modulates painted fixtures. | 302,314 and 46,026 B respectively. One binding per shared map. |
| Architecture, wires, furnishings, planting, boundaries and commercial backdrop | Original indexed assemblies in [the kit](URBAN_ASSET_PIPELINE.md). No external model licence or attribution. | Five batches. Low 185,856 triangles and 10,914,776 attribute/index bytes. Standard and High 330,092 triangles and 17,263,832 bytes, before reflection. |
| Signs and lamps | Original text, system glyphs and radial gradient | Ten 512 px wide canvases, one shared 128² halo. Two triangles per plane or sprite per view. |
| Atmosphere and road | Original shader code and Three.js Reflector from the existing MIT dependency | One sky sphere, one road plane, [reflection target](WET_SURFACE_RENDERING.md) and [rain](RAIN_RENDERING.md) at 24 position bytes per streak. |
| Rain, awning, hum, distant wash, footsteps | Original Web Audio synthesis in ambience.ts | One optional context and one four-second mono float buffer, 768,000 B at 48 kHz. No media files. |

Source JPG MD5 values in colour, normal and roughness order are `fa19772d4817754c3efab708c651f5a8`, `338da8de636ea36133170578cac82e8e` and `ec80a2929797c1b3ffc121c4f665585a`. The common [download directory](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/asphalt_02/) holds `asphalt_02_{diff,nor_gl,rough}_1k.jpg`.

### Model screening

The existing local GLB inventory contains the Receiver headphones. Reviewed catalogues for [Kenney roads](https://kenney.nl/assets/city-kit-roads), [commercial architecture](https://kenney.nl/assets/city-kit-commercial) and the [Poly by Google bicycle listing](https://poly.pizza/l/hAmINsI6or/credits) at catalogue level. The first two kits favour stylized streets. The bicycle listing credits a CC BY 3.0 model but does not establish the basket, step-through frame and fitted rack required here. No model from those listings was imported or redistributed. Authoring the fitted components together permits shared lighting, guard clearance and one set of batches. No change to the shared GLB loader.

## M11.2 · The Other Lives

All new runtime work is original project source. No models, audio files, album images, remote fonts or new material maps enter the distribution. The owner-approved [commercial reference](../concept-art/anomaly/02-other-lives.png) guides composition only. The other three Anomaly concepts remain offline references. Existing M11.1 asphalt and building material credits still apply.

| Asset group | Authoring and derivatives | Runtime budget |
| --- | --- | --- |
| Street extension | Original crossing, foundations, 15 shop lots, domestic floors, stock, noren, lantern, crates, umbrellas, arcade, alley, station shutter and wiring. Adapted in-project bicycle, plants, cabinet, poles and surface kit. | One additional group of five finish batches. See combined indexed totals below. |
| Record shop and kitchen | Original fictional seated figures, headphones, turntable, geometric sleeves, furniture and tableware. Profile silhouettes with a moving forearm and serving dish. | Two merged bodies and two moving meshes. |
| Coastal view and reading room | Original shader skies and waves, chair, lamp, book, curtains and trim. | Two merged bodies, two shaded quads. Four glass quads across the set. No extra render targets. |
| Street rain and wet road | Existing project shaders extended to the new block. | 1,700 / 3,950 / 7,500 line segments at 24 position bytes each. One 32 × 126 m road with the same reflection sizes. |
| Signs | Six original layouts using generic terms, system font rasterized at runtime. | Six 512 px wide RGBA canvases with aspect-dependent height and mipmaps, one quad per sign. |
| Domestic sound | Original Web Audio synthesis using the M11.1 noise source. | Two filtered loops and occasional pairs of short decaying sounds in the existing opt-in context. No music or speech samples. |

Japanese vocabulary was checked against examples of [中古レコード](https://tohtorecords.com/), [食堂, 定食 and うどん](https://www.tus.ac.jp/tuslife/campuslife/cafeteria/), [食品 and 日用品](https://j-net21.smrj.go.jp/startup/guide/retail/02.html) and [駅入口](https://www.japic.org/information/assets_c/2022/03/20220331_10.pdf#page=6). These references supply no artwork.

Across the four rooms, merged vertex and index arrays total 36,808 triangles and 2,089,308 bytes on Low, 66,984 triangles and 3,204,220 bytes on Standard or High. These totals exclude glass, background quads, driver overhead and temporary construction arrays. [Live renderer counts](screenshots/milestone-11.2/README.md) account for visibility and reflection passes.

The two street kits together contain 310,252 triangles in 18,412,952 bytes on Low or 515,300 in 27,223,352 bytes on Standard and High. These indexed batches include the residential block, props, utility lines and commercial architecture. Separate rooms, labels, halos, road, rain and sky are excluded.

## M11.3 · Railway

The [approved station concept](../concept-art/anomaly/03-last-station.png) is an offline composition reference. No pixels, logos or melodies were imported. The other approved concepts remain intact.

| Group | Provenance and modifications | Runtime cost |
| --- | --- | --- |
| Concourse, gates, platforms, beds, ballast, rails, ties, posts, wires, trusses, canopies, ribs, benches, display cases, guards, lamps, shutter, nearby homes | Original geometry in railKit.ts built with the in-project urban kit. The vending cabinet, planters, light sprites and finish batches reuse local work. Seeded ballast and mapped surface coordinates are generated during scene construction. | Station and neighbouring houses total 241,416 triangles and 19,318,176 bytes on Low, 326,344 triangles and 25,994,336 bytes on detailed presets. Includes index, position, colour, UV and additional local position buffers. Excludes labels, sprites, rain and transient builders. |
| Surfaces | Existing [Rough Concrete](https://polyhaven.com/a/rough_concrete), [Concrete](https://polyhaven.com/a/concrete) blend and [Dark Wood](https://polyhaven.com/a/dark_wood), [CC0](https://polyhaven.com/license). Same local cast and timber albedos and authors as M07A.2. | Shared cached textures, zero additional map downloads. The local material inventory was preferable to another model pack. Custom sweeps fit the 19 m bend and match the collision volumes. |
| Signs, analog dials, departure boards | Original Canvas drawings and fictional place names rendered with local system glyphs. | Ten quads with mipmapped canvases. Two 256² clocks, eight 768 px wide panels with height determined by aspect. |
| Rain and highlights | Original locally oriented line shader and wet material extension of the street approach. | Up to 3,800 / 9,200 / 17,500 lines before shelter masking at 24 position bytes per streak. No station reflection texture. |
| Chime, resonance, electrical drone, roof and footsteps | Original four-note call, sine harmonics and filtered noise generated in ambience.ts. | Three additional sustained source paths in the optional existing graph, gated transient sources, no media files. |
| Evidence | Native Chrome player screenshots and a silent canvas capture of the desktop traversal. | Documentation only. No production payload. |

## M11.4 · Beyond the Coordinates

The [crossing reference](../concept-art/anomaly/04-dimensional-crossing.png) guides composition only. All new meshes, shaders, drawings and music are original project work. No third-party downloads or additional runtime media are required. Costs below exclude temporary builders and driver allocations.

| Group | Source and reuse | Cost |
| --- | --- | --- |
| Gate and upper station | Modified railKit landing and reused shelter, light, bench and vending modules. Same M11.3 CC0 cast concrete and wood maps. | Revised station totals 240,612 triangles / 19,254,760 bytes Low and 325,540 / 25,930,920 detailed. |
| Deck, tracks, wires, near houses, frames and wall | causeway.ts uses the existing kit and storefront openings. Positions are swept along the route. Vertex lighting and analytic wet highlights share the station approach. | Crossing batches total 195,784 triangles / 16,247,596 bytes Low and 210,168 / 17,111,164 detailed, including mapped local coordinates. The separate dial adds 96 triangles. Low halves shelter halos and samples one lamp per wet fragment. |
| Suspended neighbourhoods | Lattice.tsx instances a gabled house, steel walkway with stairs and apartment boxes. The balcony facade is drawn locally. | Two, three or five apartment banks of 118 boxes each. One RGBA atlas at 256² / 512² / 1024², approximately 0.33 / 1.33 / 5.33 MiB with mipmaps. Low uses simpler bridge rails and omits detailed balcony and utility pieces on mid-distance houses. |
| Interiors | Repositioned M11.2 groups and existing room shaders with four matching inspection volumes. | Four shared rooms, no duplicate figures, portal targets or map requests. |
| Sky, drifting rain and dial | Original procedural fragment and point shaders. | One background, one dial and one particle batch. Up to 3,800 / 9,700 / 18,500 particles at 28 attribute bytes each before shelter filtering. |
| Score | Original notes and synthesis in crossingScore.ts on the existing ambience graph. | 13 sustained oscillators after approach, one low-pass bus, three short-lived oscillators per pluck with at most 3.51 seconds of lifetime. No sample downloads or timers. |
| Evidence | Local player screenshots and WebM with live synthesized sound. | Documentation only. See [renderer counters](screenshots/milestone-11.4/README.md). |

## M11.5 · Production chapter

The passage shell, merchandise additions, window furnishings, revised original seated figures and all new synth parts are project-authored. The surface treatments reuse existing local material maps. Patina is baked into the batch colour attribute. The marine shader uses a local sight ray behind the window returns and adds no render target. The production build includes the streetscape as a lazy chunk. The existing preview URL and gravity lab are development entries.

## M12.1 · Singularity

| Asset | Source and derivatives | Runtime cost |
| --- | --- | --- |
| Six Singularity concept PNGs | Approved user-supplied references, kept at original resolution. No imagery is copied into a material or texture. | 0 runtime bytes |
| Black hole and stellar backdrop | Original analytical shader, seeded star and filament maps, and reused original procedural cosmic dust. [Rendering notes](BLACK_HOLE_RENDERING.md) | One draw, 720 triangles, three textures. About 3.7 MiB on Low or 11.7 MiB on Standard and High, including mipmaps |
| Hall, balconies, guards, doors, seating and science instruments | Original procedural design and indexed kit, based on the owner’s visual references. Shared `StaticGeometry` metre-space projection and batching | Eight static or transparent batches, including contacts and plaques. Measured geometry counts in the evidence index |
| Stone micrograin, contact occlusion and chamber labels | Original 128² RGBA8 stone grain, 64² RGBA8 radial alpha and 768 × 512 system-type canvas atlas | Three local textures, approximately 2.1 MiB including mipmaps where used |
| Singularity ambience | Original Web Audio patch with eight sustained oscillators and proximity envelopes, controlled by the shared station audio session | No decoded audio asset. One active audio context with two chapter submix gains |
| Screenshots and recordings | Actual Chrome/WebGL2 captures, local review evidence only | 0 runtime bytes |

## M12.1A · Observatory finishes

| Asset | Source and derivatives | Runtime cost |
| --- | --- | --- |
| Brass floor charts and contact lighting | Original Canvas2D redraw of both M12.1 charts and passage lines, with baked radial contact and aperture illumination | One mipmapped 1024 × 2048 RGBA atlas on Low (~10.7 MiB) or 1536 × 2560 (~20.0 MiB) on Standard and High. Replaces the separate contact map and draw, with one floor batch |
| Ivory stone grain | Original seeded 128² pore height field, with colour and a finite-difference tangent-space normal derivative. The existing textured concrete and paving are retained for other worlds. Their more pronounced aggregate and paving joints were unsuitable for the polished ivory finish | 0.083 MiB for colour including mipmaps. Standard and High add 0.083 MiB for the normal |
| Ribs, reveal screen, instrument refinements | Original indexed curves, coaxial optical sleeves and curved profiles built from the existing kit. The supplied Gemini references remain composition studies | Geometry remains in the existing material batches. No new runtime models, images or services |
| Accretion and stars | Original revision of the procedural filament and star atlases. Scientific inspiration is cited in the renderer notes | Same texture count. Filament memory increases by approximately 0.33 MiB at all presets |
| Walkthrough audio | Recording of the opt-in M12.1 Web Audio graph during actual gameplay, captured with a browser audio stream tap | Evidence only. The playable ambience uses the existing oscillator graph |

## M12.2 · Original procedural laboratory kit

All derivatives in this section are original project work generated locally. The approved Gemini paintings remain composition references only. No external mesh, recording, font, image download or runtime dependency is used.

| Source | Derivative and cost |
| --- | --- |
| singularity/chamber.ts, kit.ts | Indexed stone, brass, dark panel, brushed metal, luminous and glass batches per chamber. One baked chart/contact atlas per room at 768² Low or 1536² otherwise, about 3 or 12 MiB RGBA with mips. One 512 × 246 console face each, about 0.64 MiB with mips. |
| singularity/orrery.ts | Two 512 × 192 clock faces, about 1 MiB combined with mips. Two dynamic hands, three moving markers. Static orbital rings and housings share chamber batches. |
| singularity/bench.ts, optics.ts | One 1026 × 480 indicated plate, about 2.5 MiB with mips, two moving slit meshes, two 32,768-float sample arrays. No event meshes. |
| singularity/suspension.ts, pendulums.ts | Shared rods, bearings and bobs. Two feathered 960-vertex ribbons and a 7.5 KiB ring of physical positions. No trail render target. |
| singularity/ambience.ts | Six additional stereo-panned oscillators in the gesture-owned graph, two per instrument. Live clock impulses, equipment hum and velocity-shaped harmonics. No sample data. |
| celestial/blackHoleShader.ts | Revised early-out and radial taper on the existing analytical sky. Same three atlases and single draw. |

## M12.3 · Original procedural promenade and hall

All new runtime assets were authored in this repository. The approved [walk](../concept-art/singularity/05-event-horizon.png) and [hall](../concept-art/singularity/06-last-experiment.png) paintings guide the composition. They contribute no runtime pixels, meshes or samples.

| Source | Construction and runtime cost |
| --- | --- |
| singularity/masonry.ts, promenade.ts | Original pierced extruded stone webs, six annular courses, indexed floor, metal guard, bench, three scopes and light inserts. Twelve exterior and five interior ribs in three instanced material batches per set. Circular profiles use 52, 76 or 104 segments. The extension shares one additional copy of the existing seeded 128² stone map and optional normal, about 0.083 MiB each with mips. |
| singularity/engravings.ts | Two original Canvas2D RGBA atlases. Deck 384 × 4096 and hall 768 × 1280 at Low, approximately 8 and 5 MiB with mips. Standard and High double both dimensions, approximately 32 and 20 MiB. One floor draw per space. No shadow map or reflection target. |
| singularity/exterior.ts, sanctuary.ts | Original proxy glazing, domes, arcades, light diffusers, black disk and brass transit. One untextured disk draw, one pivot group for the rotating instrument, all other pieces merged by material and visibility group. [Measured scene costs](screenshots/milestone-12.3/README.md). |
| singularity/ambience.ts | Nine original sine voices, nine stereo panners, per-voice level envelopes and one foundation bus added to the existing opt-in context. No sample files. |
| scripts/singularity/walk.mjs | Development screenshots and a recording of the game image and live Web Audio graph. Evidence only, zero runtime cost. |

## M12.4 · Ring compatibility slot

The Event Horizon ring asset slot reuses the existing local GLB loader and installs instanced geometry only when a validated replacement for the selected preset is available. This milestone ships the existing procedural models and textures. The optional slot requires zero additional model bytes. [Ring handoff and asset record requirements](SINGULARITY_ASSET_INTEGRATION.md)
