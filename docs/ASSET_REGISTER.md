# Asset register

| Asset | Source | Use and provenance |
| --- | --- | --- |
| `concept-art/00-original-concept.png` | Original file supplied in the repository | Visual reference for the station and exterior. No runtime use |
| `concept-art/01-human-scale.png` | Original file supplied in the repository | Human-scale and lighting reference. No runtime use |
| `concept-art/02-hero-view.png` | Original file supplied in the repository | Primary visual reference. No runtime use |
| `concept-art/03-reverse-view.png` | Original file supplied in the repository | Secondary architectural reference. No runtime use |
| `concept-art/04-floor-plan.png` | Original file supplied in the repository | Primary layout reference. No runtime use |
| Station concrete and exit | Original procedural geometry in `src/game/worlds/receiver/buildRoom.ts` | Cast slabs, formwork seams, corridor fittings and a sealed bulkhead |
| Piers, distant frames and helical stair | Original procedural geometry in `src/game/worlds/receiver/exterior.ts` | Layered sections and wedge treads merged into cullable groups |
| Workstation and archive | Original procedural geometry in `src/game/worlds/receiver/workstation.ts` | Chamfered solids, lathed parts, cable curves, and modeled control markings and paper |
| Receiver leads, cable bundles and mount hardware | Original procedural curves in `src/game/worlds/receiver/cables.ts` | Static tubes, floor clamps, feedthrough covers and pier mounts |
| Concrete and wood maps | Seeded textures in `src/game/worlds/receiver/Receiver.tsx` | Two 128 × 128 textures generated in memory |
| Sky, stars, planet and rings | Original procedural geometry and shaders in `src/game/rendering/Vista.tsx` | Distant scene surfaces and a generated one-dimensional ring texture |
| Signal favicon | Original waveform drawn for this milestone in `public/signal.png` | Local 64 × 64 PNG |
| Typography | System font stacks | No downloaded fonts |
| Development captures | Chromium screenshots of the procedural Receiver | Baseline and final QA imagery under `docs/screenshots/milestone-02/` |

The source references are preserved in place. Their original licensing is undocumented in the repository. Runtime art is generated locally or created for this milestone. Runtime code dependencies and their versions are recorded in the npm lockfile and retain their upstream licenses.
