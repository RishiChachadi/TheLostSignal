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
| Board-formed concrete | Seeded textures in `src/game/worlds/receiver/materialMaps.ts` | Three 256 × 256 maps for albedo, relief and specular variation |
| Paving, wood, enamel and fabric | Seeded textures in `src/game/worlds/receiver/materialMaps.ts` | Four 128 × 128 sRGB maps with shallow grain and wear |
| Contact occlusion | Original procedural decals in `src/game/worlds/receiver/ContactShadows.tsx` | One merged batch and a shared 64 × 64 linear falloff texture |
| CRT phosphor | Original shader in `src/game/worlds/receiver/CathodeScreen.tsx` | Idle shader and an on-demand canvas for live samples and recovered text |
| Sky, stars, planet and rings | Original procedural geometry and shaders in `src/game/rendering/Vista.tsx` | 256 × 128 linear cloud-density map and one 160 × 1 sRGB ring strip with linear alpha |
| Lightwell and canyon haze | Authored vertex-color grading, lights, and gradient cards | Static color grading and optional world-space translucency |
| Receiver dials and markings | Original primitives and canvas lettering in `InstrumentFace.tsx` | Physical frequency and gain controls with a lock indicator |
| Radio sound | Web Audio synthesis in `src/game/signal/radioAudio.ts` | Seeded filtered noise, a quiet monitor carrier and an acquisition tone |
| Canyon & passage sound | Web Audio synthesis in `src/game/signal/canyonAudio.ts` | Structural resonance cue and filtered distant water ambience |
| Exit bulkhead & water plane | Procedural geometry and water shader in `src/game/worlds/receiver/ExitDoor.tsx` | Animated door leaf, lock indicator and shallow reflective threshold shader |
| Transmission 001 | User-supplied official text in `src/game/signal/transmissions.ts` | In-world CRT record and HTML archive entry |
| Anomaly 001 | Authored state machine and entry in `src/game/anomalies/anomaly.ts` | Observation-gated staircase transformation and archive record |
| Signal favicon | Original waveform drawn for this milestone in `public/signal.png` | Local 64 × 64 PNG |
| Typography | System font stacks | No downloaded fonts |
| Development captures | Chromium screenshots of the procedural Receiver | Baseline and final QA imagery under `docs/screenshots/milestone-02/` |
| Cinematic comparison captures | Chromium screenshots of the procedural Receiver | Eight matching views and material, atmosphere, and final QA panels under `docs/screenshots/milestone-03/` |

The source references are preserved in place. Their original licensing is undocumented in the repository. Runtime art is generated locally or created for this milestone. Runtime code dependencies and their versions are recorded in the npm lockfile and retain their upstream licenses.
