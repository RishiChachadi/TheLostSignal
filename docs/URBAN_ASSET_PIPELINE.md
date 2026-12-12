# Urban kit

Use [layout.ts](../src/game/worlds/anomaly/layout.ts) for lot extents, placement, fixture lights, floors, clearances and blockers. A lot gives the side (−1 west, +1 east), south and north edges, facade type, entrance Z and absolute wall X. House offsets project from that wall toward the road. Keep moving objects outside the static batches.

| Type | Assembly |
| --- | --- |
| 0 | Plaster, pitched roof, small hood, sliding lattice door, mailbox |
| 1 | Deep tiled canopy, lantern, warm upstairs curtains and metal guards |
| 2 | Three storeys, horizontal timber courses, braced balconies and flat parapet |
| 3 | Ribbed rolling shutter, overhead casing, optional fabric awning |

`kit.ts` caches source shapes per build. It transforms indexed vertices into five shared batches with world-scale texture projection, face-dependent ambient colour, local inverse-square lighting and contact shading. Large facade panels subdivide for lighting. Low reduces cable segments, spokes, wheel rings, foliage, curtain folds and tile seams. Standard and High share detailed architecture. The render loop updates the camera and rain time independently of React.

Use the local surface cache for external maps. Keep signs original and fit the sign plane to a backing. `Signs.tsx` uses system Japanese glyphs. A machine without a Japanese font can show missing glyphs. Use the [prop process](PROP_PIPELINE.md) for any future GLB. The [register](ASSET_REGISTER.md) covers this pass.

## Structural review

Check the model against the actual hull in [residential.test.ts](../tests/residential.test.ts). Keep the narrow curb overlap to avoid binary rounding gaps between floor rectangles. Inspect supports from both street directions and each alley. Check step-up, awning headroom, door recesses, gate returns, gutter drops, brackets, basket stays and the cable endpoints. Use the same capture poses after changes. The tests cover traversal and finite geometry. They cannot certify the visual fit of every fastener.
