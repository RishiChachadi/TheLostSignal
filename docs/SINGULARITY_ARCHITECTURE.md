# Singularity architectural kit

The main hall is approximately 32.6 × 22.8 m inside its structural envelope and 15.25 m high at the crown. `layout.ts` owns its navigation dimensions, furniture placement, entrance geometry, glazing curve and collision charts. X increases east, Y up, and Z south. The passage starts beyond the south end of the observatory floor. Its collision and hall slab meet at Z 14.4.

| Module | Construction |
| --- | --- |
| Structural ribs and vault | Indexed annular ribs sweep deeply around the enclosure. Tapered footings merge into the ribs. Tiled curved vault panels span a continuous backer with recessed joints. |
| Panorama | Curved glazing panels rise from a bowed sill to the same profile as the vault. Shallow silver bars and deeper ivory mullions follow the panel boundaries. |
| Galleries and rails | Curved slab sections use swept rectangular bands. Tapered brackets tie the slabs into the side walls. Metal uprights, a brass cap and glass infill continue along the gallery edges and panoramic rail. |
| Floors | Curved ivory tiles meet narrow grout joints. Brass radial charts and linear inlays identify the circulation axis. Smooth vertex tinting suggests light coming through the window. |
| Doors | Three open laboratory entrances and one sealed aperture use arched ivory frames, brushed-metal details, dark faces and original atlas labels. The three experiments use separate label colours. |
| Furnishings | Fluted circular pedestals carry the supported ring assembly and yoke-mounted telescope. The curved cushioned bench uses four visible legs and backrest supports. The two consoles share the same enclosure and switch cluster. |
| Lighting | Neutral ambient fill, warm directional accretion light, small groups of local luminaires and radial contact decals. Recessed light strips are geometry with an unlit material. |
| Batching | Materials share indexed geometry across static modules. Low samples an ivory albedo map in Lambert. Standard and High add material roughness variation and finer curved profiles. Glazing has a single low-opacity pass with depth writes disabled. |

## M12.1 structural audit

- **Foundations and ceilings.** The five ribs descend to chamfered footings and are embedded into the vault shoulder. The crown ring ties back to neighboring ribs. The rear and side panels run to the vault arc. The passage closes under the ceiling and behind its sealed dial. Metre-scaled projection keeps stone grain comparable across slab and wall pieces. The panel test checks index winding and UV orientation.
- **Windows and railings.** The same front curve drives panes, sill, hundreds of vertex positions and collision samples. Guard collision spans the full width across overlapping samples. The solid sill and viewport remain collision boundaries beyond the guard. Adjacent panes share edges and the structural bays meet the vault. Upper galleries are supported by wall brackets and enclosed by glass rails. There is no route from the floor onto the galleries.
- **Floor and furniture.** The passage and hall share an exact 0 m floor elevation. Bases and instrument seats share the floor datum. The floor and player volumes are independent of rendered triangles. The guard, door panels, bench and instruments have dedicated bounds. Targets use the shared two-metre inspection ray with occluders. Jump tests exercise the arrival seam and north limit.
- **Closed chambers.** Three dark doors and the Event Horizon Walk plate use matching wall volumes. Each face is fully backed by the perimeter wall. There is no transition zone or traversable room behind any door.

The kit uses original generated geometry, local shader code and no downloaded meshes. Lighting avoids shadow maps and reflection buffers. The benchmark records live resource counts for the scene and its load/unload cycles.

## M12.1A finish

- Vault ribs use stepped cross-sections for a shadow cove, chamfer and outer shoulder. Stone planes, slightly recessed channels and thin silver inserts follow the same structural axes. The outer tile backer extends radially behind the inner panels to keep it clear of the visible ceiling.
- The original bowed glazing remains. Four deeper post assemblies carry the visual load, with narrower metal intermediate frames and lateral rails at the sill and upper rows. Both primary viewing axes land between the posts. The existing full-width guard and glazing collision curves still protect the edge.
- Under the two nontraversable galleries, tapered brackets land on wall shoes. The gallery fascia has an ivory lip, a dark reveal and a recessed emitter. Wall fields and closed chamber liners receive baked vertex occlusion.
- The same two astronomical floor charts use a single mipmapped colour atlas with continuous world-planar UVs across every floor tile. Routed brass widths and tick hierarchies are legible at ordinary distances. Baked translucent pools provide grounding beneath four separate bench feet and under the original instrument stands. Geometry uses the original floor height and grout spacing.
- Light gradients use fixed vertex colours, the floor atlas, sky fill and a small passage lamp. The floor stays Lambert across presets. Low stone uses a single colour map. Standard and High stone add a subtle tangent-space normal derivative. The trays keep a satin metal response and clear glazing uses a single transparent pass.

## M12.2 west extension

The closed-chamber description above is historical. The three west openings share the existing aperture axes. The east door remains backed. The hall ends at X −11.4 and the short galleries meet the rooms at −14.35. Local lab coordinates face the apparatus along −Z. The clock room faces north and the other two rotate by a quarter turn. The local-to-world transform drives equipment bounds, inspection boxes and console viewpoints. The existing hall slab, arrival, gallery, furniture and window stay in place.

The room kit merges static pieces by material, with individual moving meshes for hands, orbit markers, slit apertures, links and joints. Repeated moving links share geometry. Each room has its own indexed batches for visibility control. A camera frustum test at the outer and inner apertures and a conservative horizontal sightline test suppress occluded rooms. The hall remains visible when looking back through an opening. The fixed sky and lighting are independent. The dark portal behind the arrival is unchanged.

The session reducer's instrument phase freezes locomotion while the active simulation continues. A modal HTML control surface keeps Tab inside the desk, releases capture and restores the player on dismissal. The optical plate, analytical orbits and pendulum trails have no gameplay collision of their own. The pedestals, enclosure, screen, rails, walls and consoles carry dedicated collision. The ceiling bounds protect jumps near the entrance arches. Position reset and safe recovery still use the existing passage spawn.

## M12.3 · East extension

The east wall now opens at Z −3.9. The reveal is 4.6 m long. At X 16 the deck flares from the passage to 6.36 m across. A 45 m approach leads into a half-turn of radius 22 m and a 6 m final straight. The two 9.2 m viewing bays are centred 30 m and 84 m along the deck. The last hall runs west from X 55 to 15, centred on Z −47.9. Its envelope is 40 × 24 × 17 m plus the roof. The instrument stands at X 37.

- **Spatial model.** `horizon.ts` supplies the plan to the renderers, collision chart, tests and review driver. Increasing station follows the walk. Positive lateral offsets point right. Overlapping floor rectangles carry the footprint through the turn. Short overlapping rail boxes trace the edge independently of the rendered segments, including both bay flares. They extend above the cap to prevent jumping off. The centreline stays on the observatory datum.
- **Structure.** Two sets of instanced circular ribs share a construction profile with bevelled, pierced webs. A swept rail, dual edge bands, inset deck lights and tapered underbraces follow the curve. The actual panorama and the observatory passage provide the views through the structure. The bowed east facade, domes and laboratory shells stand in for distant exterior detail. The elevated galleries are scenic.
- **Light.** Vertex shading darkens the stone feet. Mipmapped charts combine tile joints, brass rules, dial divisions, contact pools and soft fixed shadows. Neither the floor shading nor the opaque blue-grey clerestory produces live reflections. A black unlit depth-writing disk sits behind concentric stepped returns. The celestial renderer has no special case for this room.
- **Lifetime.** The shared scene uses separate culling groups for the promenade, observatory exterior, far shell and hall. An aperture frustum test suppresses the bridge when facing the black opening. The workshop owns every generated map, material, merged geometry and instance buffer. Quality changes and unmount release the workshop. The labs retain their existing instruments and room clocks.
- **Handoff.** `FinalExperiment` owns the idle, aligning, measured and ready phases. While the session is in instrument mode, a 2.4 s eased rotation brings the inclined tube to level. The model emits a single preview-ready result for the future Void destination only on explicit activation after measurement. The preview displays its boundary and consumes no travel request. Dismissal, reset, context loss and pause discard readiness. No save schema, discovery ID, registry entry or automatic camera sequence is added.

## M12.4 · Production ownership

The registry imports lightweight spawn data and lazy-loads the world definition. Entering from The Anomaly saves the corridor arrival at (−5.7, 0, 21.9), with yaw 0. Returning saves the terminal platform at chart (0.35, 0, −498.7), with yaw π. The short-range dial interaction and dark threshold veil join the existing world-space inspection and async transition systems. The optional long-range reading of The Anomaly dial remains available before the crossing. The preview panels use the isolated development storage key.

Each loaded Singularity visit creates one set of simulation models and one transit controller. The scene, modal panels and chapter audio share those instances. Unloading a world releases its batches, textures, audio graph and models. The Singularity uses its established non-MSAA render profile. Crossing into or out of that profile recreates the canvas and hands desktop look to drag controls when pointer capture must be released. Saved progress uses the established v1 schema and named spawns. The production Archive import copies only allowlisted v1 preview observations, deduplicates IDs and records a receipt so a reset can leave the production Archive empty.

### M13 handoff

The sole eligible event is the successful return of `FinalExperiment.activate()` after the player explicitly chooses the action during the measured phase. The current result is `{ destination: 'void', status: 'preview-ready' }`. A future coordinator can consume that result in the same UI action that activated the transit. Consent, model readiness and the scene transition should remain separate. M13 should retain the current hall as a recovery destination, suppress locomotion while its cinematic owns the camera, and make successful completion of that experience an explicit coordinator event. Dismissing the current modal, pausing, hiding the page or losing graphics clears readiness. No destination or completion is saved by readiness alone.

[Asset integration and exact ring placement](SINGULARITY_ASSET_INTEGRATION.md)
