# Cold Storage Design (`World 02`)

Milestone 10 implements **World 02: *Cold Storage*** as the third playable environment of *The Lost Signal*, contrasting the sunlit sandstone courtyard of World 01 (*Memory Tide*) with a freezing late-evening alpine ridge, snow-bound observation terrace, and warm amber-lit archive facility housing unfinished creative work.

## Concept References

| Reference | Role | Location |
| --- | --- | --- |
| Primary hero composition | Blue-hour alpine dusk, timber ceiling soffit, glowing frosted 6-pane windows, metal pipe railings, snow drifts | `concept-art/cold-storage/01-hero.png` |
| Archive room interior | Timber beams, steel shelves, cardboard boxes, reel-to-reel tape recorder, acoustic guitar, work desk & brass lamp | `concept-art/cold-storage/02-interior.png` |
| Reverse exterior elevation | Cantilevered concrete terrace on cliff piers, 18-step exterior staircase, lower overlook bench, timber departure tunnel | `concept-art/cold-storage/03-exterior.png` |
| Architectural floor plan | Authoritative zone flow (`01` Arrival Tunnel -> `02` Restoration -> `05` Terrace -> `03` Archive -> `04` Vault -> `07` Stairs -> `08`/`06` Overlook -> `09` Departure) | `concept-art/cold-storage/04-floor-plan.png` |
| Modular asset sheet | 14 modular architectural & prop kits (`01`–`14`) | `concept-art/cold-storage/05-modular-assets.png` |

## Dimensioned Layout (`src/game/worlds/coldStorage/layout.ts`)

All coordinates follow `1 unit = 1 m` (`X` East, `Y` Up, `Z` South):

- **01 Arrival Tunnel (`EL +3.24 m`, `X in [-21.0..-16.0], Z in [-2.6..+0.4]`)**: Houses `Return to Memory Tide` (`[-20.6, 4.4, -1.1]`, `walkZone` at `X <= -19.55`). Player spawns at `[-18.4, 3.24, -1.1]`.
- **02 Restoration Workstation (`EL +3.24 m`, `X in [-16.0..-11.2], Z in [-3.4..+1.4]`)**: Sheltered vestibule housing the thaw deck and frozen reel (`[-13.7, 4.2, -2.55]`). Inspect the reel and start the deck to recover `'cold-restoration-bench'`.
- **05 Observation Terrace (`EL +3.24 m`, `X in [-11.2..+6.8], Z in [-0.2..+4.2]`)**: Cantilevered concrete slab supported by 5 grounded piers (`Y = -6.0..+3.24 m`) anchored into the cliff face, sheltered by a timber-plank concrete soffit (`bottomY = 6.35 m`).
- **03 Main Archive Room (`EL +3.24 m`, `X in [-11.2..+4.2], Z in [-6.8..-0.2]`)**: Warm amber timber-ceilinged workspace (`bottomY = 6.25 m`) featuring two transparent 6-pane frosted industrial windows, heavy propped steel door (`X in [-4.0..-2.4]`), `Archive Work Desk`, `Vintage Tape Recorder`, and `Acoustic Guitar`.
- **04 Frozen Records Vault (`EL +3.24 m`, `X in [+4.2..+12.8], Z in [-5.8..-1.2]`)**: Cooler blue-lit storage vault holding frosted steel shelves and `Frozen Records Vault` boxes (`[8.4, 4.35, -3.5]`).
- **07 Exterior Staircase (`EL +3.24 -> +0.00 m`, `X in [4.2..6.6], Z: 4.20 -> 11.04`)**: 18 concrete steps (`0.18 m` riser × `0.38 m` run), grounded on a continuous concrete stringer spine into the rock slope, flanked by sloped pipe handrails.
- **08 Lower Walkway & 06 Mountain-View Bench Overlook (`EL +0.00 m`, `X in [3.2..20.5], Z in [10.66..17.6]`)**: Cliffside concrete catwalk supported on piers, leading to `Sit on Observation Bench` (`[5.9, 0.7, 16.5]`), where players can sit indefinitely (`Stand up` via `E`, `Esc`, or touch button).
- **09 Departure Tunnel (`EL +0.00 m`, `X in [20.5..25.5], Z in [11.2..14.2]`)**: Timber-framed rock tunnel (`bottomY = 2.95 m`) terminating at `The Anomaly Threshold` (`[24.8, 1.35, 12.7]`).

## Soundscape & Progression (*Things Left Unfinished*)

- **Audio**: Gentle exterior mountain wind (`getAmbientMix` `0.72` outdoors vs `0.12` inside upper rooms), crisp snow footsteps (`'snow-step'` cue when `z > -0.2`), and warm guitar/tape chords (`'restoration'`, `'memory'`, `'paper'`, `'shuffle'`). Audio is optional for all progression.
- **Progression**: Completing the restoration plus the archive desk, tape deck or overlook updates `The Anomaly Threshold` ahead of World 03 (*The Anomaly*).

## M10A.1R exterior review

The arrival terrace offers a view of archive glazing, the stair and the eastern cirque from `(-10.24, 4.94, 2.22)` at eye height. The bench keeps its original inhabited viewpoint with the outpost below the distant skyline. Turning towards the facility from the exterior stairs frames the soffit, archive lights, reinforced piers and railing. The floor plan remains the spatial authority. [Native captures and comparison](screenshots/milestone-10a.1r/README.md)

## M10A.2 archive production

The restoration bench now has a numbered deck, fragile reel, low-heat control and repair log. Inspect the reel, then start the deck with E, pointer-lock click or the touch Inspect button. The lamp warms, frost clears and the reels take up tape over 6.4 seconds. The existing discovery ID saves at completion. Pausing, resetting, losing focus or crossing a threshold clears the transient sequence. Existing completed saves open the recovered record directly. The Archive offers an original short audio fragment with native playback controls and a textual description. Reduced motion keeps the reels still while the status light and caption communicate progress.

The archive groups shelves and take sheets at the west wall, music in the northwest corner, and an unfinished drift bridge on the window desk. The east vault uses cool task light, labelled frost-banded cases and a temperature gauge. Once the reel is recovered, the vault light lifts subtly. Text in the HTML Archive is fictional and remains readable without WebGL. [Interior captures and verification](screenshots/milestone-10a.2/README.md)
