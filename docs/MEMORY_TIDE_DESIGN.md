# Memory Tide Design (`World 01`)

Milestone 09 completes **World 01: *Memory Tide*** as the finished second environment of *The Lost Signal*, contrasting the cold brutalist interior and cosmic void of World 00 (*The Receiver*) with a sunlit Indian stepwell courtyard washed in shallow water and childhood nostalgia.

## Concept References

| Reference | Role | Location |
| --- | --- | --- |
| Primary atmospheric & composition hero | Pastel rose/violet sunset sky, foreground boat water bay, tiered colonnades, distant arched viaduct silhouettes | `concept-art/memory-tide/01-hero.png` |
| Reverse north-facing symmetry | Double-storey central pavilion, 2F balustrade gallery, interior stairs, mirrored north colonnade & return portal | `concept-art/memory-tide/02-reverse.png` |
| Modular sandstone kit | Carved fluted columns, bracket capitals, horizontal relief friezes, sloping chhajja eaves, scalloped kangura parapets, turned balusters, stepping stones | `concept-art/memory-tide/03-architectural-assets.png` |
| Preliminary spatial layout | Expanded and verified into the continuous 40 × 48 m courtyard (`[-19..19, -22.2..22.2]`) | `concept-art/memory-tide/04-floor-plan.png` |

*(Repository stores the four approved PNG sheets using `.png` filenames rather than `.webp`.)*

## Layout & Elevation Grammar

All floor slabs, step flights, obstacles, and ceilings live cleanly in `src/game/worlds/memoryTide/layout.ts` (`1 unit = 1 m`):

- **North Arrival Colonnade (`y = 1.44 m`, `Z in [-22.2..-14.2]`)**: Holds `Return to The Receiver` (`[0, 2.75, -22.25]`) and broad 0.18 m stepwell ghats descending to both the central crossing and the north-west boat bay.
- **Shallow Reflective Basin (`y = 0.00 m`, `WATER_Y = 0.12 m`, `X in [-13.5..13.5], Z in [-14.2..14.2]`)**: Ankle-deep basin lined with seamless flagstones and irregular `0.18 m` stepping stones bridging North, West, East, and South approaches.
- **Central Two-Storey Pavilion (`1F y = 0.72 m`, `2F y = 3.60 m`)**: Open 4×4 sandstone pillar grid, four symmetrical ghat approaches, and an interior 16-riser eastern staircase (`X in [2.15..3.45], Z: +2.6 -> -2.84`, `0.18 m` risers) ascending through an open stairwell cutout guarded on 2F by a U-shaped balustrade (`X = 1.98 / 3.62`, South cross-rail `Z = 2.55`) leading to `Upper Pavilion Gallery`.
- **West & East Shaded Colonnades (`y = 1.08 m`)**: Connected via `1.26 m` corner treads to North and South terraces. Includes the West low sandstone ceiling beam (`bottomY = 3.18 m`, `2.10 m` headroom) and the **East Memory Gathering Alcove** (`gatheringBenchBox [17.6, 1.32, 0]`) holding two cooling earthenware chai cups, a folded paper note, and a warm glowing brass lantern.
- **South Departure Courtyard (`y = 1.44 m`) & Open Horizon**: Central gateway pavilion (`Cold Storage Threshold [0, 2.75, 22.15]`) flanked by low balustrades so the distant multi-pier arched viaduct (`z = 42`) and chhatri pavilions silhouette cleanly against the dusk mist.
- **Optional Side Plinths (`0.40 m`)**: Non-blocking raised stone plinths at `[-12.0, -2.5]` and `[12.0, 2.5]` rewarding optional `Space` / touch jumps without blocking progression.

## Modular Kit (`src/game/worlds/memoryTide/kit.ts` & `buildCourtyard.ts`)

| Module | Geometry / Instancing | Low LOD Adaptation |
| --- | --- | --- |
| `01` Carved Pillar | Stepped base, square dado, 8-sided fluted shaft, carved bands, 4-way bracket capital (`44` instances) | Simplified 6-sided shaft & single bracket tiers |
| `02` Horizontal Frieze | Molded bands + recessed geometric ornament relief | Preserved |
| `03` Roof Cornice + Kangura | Under-eave corbels, projecting sloped *chhajja* eaves, instanced scalloped merlons | Half-density merlon count (`1-box` simplification) |
| `04` Staircases | `0.18 m` stone risers (`<= 0.24 m` auto step-up) | Preserved |
| `05` Balustrade | Vase-turned `LatheGeometry` balusters (`8` segs) + end newels | `4` segs, half density |
| `06` Floor Slabs | Seamless submerged flagstones (`0.00 m`) + colonnade slabs | Flush non-chamfered boxes |
| `07` Stepping Stones | Irregular warm sandstone plinths proud of `WATER_Y` by `6 cm` | Preserved |
| `08` Rooftop Chhatri | 4-pillar rooftop pavilion domes crowning corners & distant viaduct | Simplified merlon trim |
| `09` 2-Storey Pavilion | Full double-tier hero assembly at `[0, 0, 0]` | Uses Low kits |

## Signature Sequence & Soundscape (*Ripples of Recognition*)

- **Paper Boat (`src/game/worlds/memoryTide/PaperBoat.tsx`)**: Anchored near the NW ghat corner (`[-9.2, WATER_Y + 0.015, -8.2]`). Interacting (`Release Paper Boat`, or passive exploration without audio required) logs `'boat-released'` into `lost-signal:world-progress:v1`, emits a crisp concentric launch ripple, sails peacefully along a smooth curve toward the central Pavilion edge while shedding trailing wakes, and updates Archive summary copy.
- **Gathering Bench & Cold Storage Cues**: Inspecting `Gathering Bench` logs `'memory-courtyard-fragment'` and triggers a warm plucked chord (`canyonAudio.ts` `'memory'` cue); once both boat launch and gathering memory are found, `Cold Storage Threshold` updates from exploratory guidance to previewing the next chapter cleanly.
- **Audio & Comfort**: Basin footstep splashes (`'splash'` filtered impulse), soft stone steps (`'step'`), and basin-depth wind/water ambience stay muted until explicitly toggled (`muted = 0` verified in Playwright audio review), and micro-waves, boat drift, and transition animations respect `(prefers-reduced-motion: reduce)`.
