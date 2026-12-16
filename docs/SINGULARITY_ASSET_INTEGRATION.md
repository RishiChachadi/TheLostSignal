# Singularity asset integration

Use local glTF 2.0 binary exports for visual replacements. Keep one metre per unit and export with glTF's Y-up transform. Runtime X increases east and Z south at the world origin. Apply object transforms in Blender and place the asset origin at the documented attachment point. Export one default scene. Embed textures in the GLB or serve relative texture URLs with the app. Use sRGB for base colour and emissive images, and linear data for normals, occlusion, metallic and roughness channels. An optional baked occlusion map uses its declared UV set. The runtime lights remain authoritative. Keep emissive values restrained and avoid baking the black hole or other transient lighting into the surface.

| Contract | Ownership |
| --- | --- |
| Visuals | Procedural module or local GLB bound to the same placement transform |
| Collision and inspection | Metre-based floor, obstacle and target bounds in `layout.ts` and `horizon.ts` |
| Movable parts | Named empty at the mechanical origin, with the moving meshes as children. Apply authored rotation to the empty through the instrument controller. |
| Finishes | Stable glTF material names. The world can override them with quality-specific Three materials. The caller owns overrides. |
| Lighting | Observatory `Lighting`, baked floor maps and per-material emissions |
| Lifetime | The shared local asset cache leases decoded resources. Instances release their instance buffers immediately and release their lease on swap or unload. The last lease disposes shared geometries, materials, textures and bitmaps. |

Supply individual Low, Standard and High paths as available. Missing variants, failed requests and missing required ring meshes leave the procedural ring in place. The current manifest has no model URLs. The renderer batches each loaded ring mesh into twelve instances instead of cloning a separate drawable per arch. Keep the ring model static and merge pieces that share a finish. A future moving prop can use the same loader with an individual scene clone and an explicit named pivot. The transit's current pivot is 1.91 m above its pedestal origin at world X 37 and Z −47.9. Its tube rotates around local Z through −0.53 rad. Keep runtime interaction state in the controller and use authored animation only to display that state.

## Event Horizon Walk ring handoff

Export **one unscaled ring**, upright in local XY, with local Z through its depth. Origin is the walkway centre at deck level, where the deck passes through the ring. Required mesh names are `RingBody`, `PierLeft` and `PierRight`. Additional static meshes can carry trim. Suggested material slots are `Ivory`, `ChampagneBrass` and `Recess`. The ring supports and inset lamps can be included in the same GLB. The separate crossbeam, underside braces, floor, railings and lights along the walk stay in the existing geometry.

| Feature | Local dimensions in metres |
| --- | --- |
| Ring centre | (0, 4.60, 0) |
| Inner radius and nominal outside radius | 6.045 / 6.85 |
| Vertical envelope | Y −2.25 to 11.45 |
| Maximum ring depth | 0.772, centred on Z 0 |
| Pier base footprint | Outer edges X ±8.31, each base 3.82 wide and 0.83 deep |
| Pier structural web | Springs from Y 0 to 5.80. Approximate inner and outer X at deck are 4.38 and 8.21 on the right, mirrored on the left. |
| Crossbeam interface | Y −0.55 centre, 0.92 tall and 1.25 deep, 16.50 metres wide before instance scaling |
| Traversable interface | Preserve the entire deck cross-section and rails. Keep the tapered webs and footings outside the clear pedestrian opening. |

`ringPlacements` uses stations 5, 16, 23, 37, 48, 57, 67, 76, 92, 101, 109 and 116 metres, in that order. Each origin is `walk(station)`. Rotate around Y by `bearing(station) - π/2`. Local −Z faces along the promenade. Scale local X and Y together by 1.00, 1.09, 1.09, 0.97, 1.07, 1.13, 1.04, 0.99, 1.08, 1.04, 1.00 and 0.96. Z scale stays 1. Keep the lower arc so the underside reads coherently from the opposite bay. The separate roofed hall ribs use their own profile and placement.

Before adding an export, record its author, redistribution rights, texture dimensions, mesh and material counts, triangle totals at each quality, and the package size. Check the ring silhouette from both ends and confirm that its feet align with the crossbeam. Inspect clear walkway edges and photographs on all presets. Benchmark the busiest sightlines on Intel and the Omen before adopting the new asset.
