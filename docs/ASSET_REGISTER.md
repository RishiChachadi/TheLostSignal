# Asset register

| Asset | Source | Use and provenance |
| --- | --- | --- |
| `concept-art/00-original-concept.png` | Original file supplied in the repository | Visual reference for the station and exterior. No runtime use |
| `concept-art/01-human-scale.png` | Original file supplied in the repository | Human-scale and lighting reference. No runtime use |
| `concept-art/02-hero-view.png` | Original file supplied in the repository | Primary visual reference. No runtime use |
| `concept-art/03-reverse-view.png` | Original file supplied in the repository | Secondary architectural reference. No runtime use |
| `concept-art/04-floor-plan.png` | Original file supplied in the repository | Primary layout reference. No runtime use |
| Station, props, piers, and stair | Original procedural geometry in `src/game/worlds/receiver/buildRoom.ts` | Runtime meshes generated from code |
| Receiver leads and cable bundles | Original procedural curves in `src/game/worlds/receiver/cables.ts` | Static tube geometry and mounts merged into the existing mesh batches |
| Concrete map | Seeded texture in `src/game/worlds/receiver/Receiver.tsx` | Runtime texture generated in memory |
| Sky, stars, planet and rings | Original procedural geometry and shaders in `src/game/rendering/Vista.tsx` | Runtime backdrop |
| Signal favicon | Original waveform drawn for this milestone in `public/signal.png` | Local 64 × 64 PNG |
| Typography | System font stacks | No downloaded fonts |

The source references are preserved in place. Their original licensing is undocumented in the repository. Runtime art is generated locally or created for this milestone. Runtime code dependencies and their versions are recorded in the npm lockfile and retain their upstream licenses.
