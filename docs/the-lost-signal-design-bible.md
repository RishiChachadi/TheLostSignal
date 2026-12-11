# THE LOST SIGNAL — Creative and Technical Design Bible (v2.0)

Version 2.0 · Consolidated creative and technical specification. World 00 (*The Receiver*) is frozen at Milestone 07A.5 as the production reference, and Milestone 08 establishes the multi-world engine, jumping physics, and the World 01 (*Memory Tide*) traversal prototype. Full World 01–06 productions (Milestones 09–16) remain planned future chapters.

## 1. Core Identity and Direction

*The Lost Signal* is a personal, first-person atmospheric exploration experience built in WebGL 2, React Three Fiber, Three.js, and Web Audio. Its tone stays coherent across worlds rather than drifting into disconnected technical demonstrations.

- **Artistic balance**: 40% cosmic brutalism · 25% analog futurism · 25% cosmic nostalgia · 10% impossible reality.
- **Emotional pillars**: Awe, nostalgia, existential curiosity, and contentment.
- **Palette & materiality**: Void (`#0B0D10`), aged cream (`#E6E0D4`), amber (`#D6A66D`), cold slate (`#627B91`), rust (`#913E29`), and oscilloscope phosphor green (`#BFE5B6`). Warm tungsten light signifies recovered human presence; cold slate and directional mist belong to monumental architecture; midnight cosmos holds negative space.

## 2. Narrative and Philosophical Direction

- **Framing**: The visitor’s identity is never explained. The original transmission (`EARTH / 2026 / PARTIAL SIGNAL`) was sent by the creator’s fictional future self; its exact mechanism and source remain unresolved.
- **Structure**: Worlds represent fragments of memory, curiosity, and consciousness entangled with an indifferent, incomprehensible cosmos. Written, visual, and musical fragments follow no mandatory chronological order and never force a definitive answer about the universe.
- **Privacy boundary**: The creator’s real identity, biographical history, and private records remain hidden or explicitly excluded from production artifacts. Memories and environments are fictionalized rather than presented as literal autobiography.
- **Philosophical foundation**: The work explores balance, curiosity, friendship, guilt, happiness, love, impermanence, uncertainty about choices, and acceptance. Its guiding sentiment is *"Live and let live. Do your karma."*
- **Cultural and spiritual influences**: Later worlds incorporate respectful Indian architectural and philosophical resonances inspired by Krishna, Vishnu, and the *Bhagavad Gita*—specifically *Nishkama Karma* (*Bhagavad Gita* 2.47, *"karmaṇy evādhikāras te mā phaleṣu kadācana"*: dedication to thoughtful action without anxious attachment to outcomes, guarded against inaction) and *Samatvam* (equanimity, BG 2.48). Before implementing specific sacred quotations or iconography in M09–M13, verify exact textual provenance and treat traditions reverently without imposing dogmatic metaphysical conclusions or exposing private beliefs.

## 3. World Rules and Main Journey

Target a core main journey of approximately **22–30 minutes** (excluding optional exploration and indefinite rest at the final shore), with no forced timers. Worlds connect in a primarily linear progression while allowing visitors to revisit unlocked locations.

1. **World 00 — The Receiver (Implemented & Frozen at M07A.5)**: An analog concrete and timber monitoring station overlooking monumental chasm piers and a ringed gas giant. Tuning the physical RF receiver recovers `TRANSMISSION 001` and arms the observation-dependent exterior helical staircase anomaly, unsealing the transitional flooded passage.
2. **World 01 — Memory Tide (M08 Prototype Implemented / Full Production in M09)**: Shallow reflective water under twilight skies, shaped by Indian stepwell and pillared courtyard geometry. M08 validates the stepwell spatial blockout, jumping/elevation physics, and Receiver ↔ Memory Tide transitions; M09 adds full artistic production, fictionalized fragments of childhood curiosity, ordinary friendships, quiet wonder, and observation-based threshold shifts without rewriting factual records.
3. **World 02 — Cold Storage (M10)**: Snow, frost-bound archives, half-built concepts, and suspended prototypes examining uncertainty around past choices and unrealized possibilities.
4. **World 03 — The Anomaly (M11)**: A grounded midnight Tokyo-inspired neighborhood bathed in light drizzle that gradually bends toward impossible geometry, localized directional gravity, psychological unease, and brief alternate-reality silhouettes of absent people.
5. **World 04 — The Singularity (M12)**: Mathematics, music, physics, consciousness, and astronomical phenomena culminating in a luminous singularity, token-like conceptual combinations, and the signature multidimensional crossing sequence.
6. **The Void (M13)**: An intentional expanse of silence and emptiness. No grand exposition, creator reveal, or cosmic explanation—only stillness and, optionally, a terse written fragment.
7. **World 05 — The Unwritten Frontier (M13)**: A serene ocean shoreline with distant coastal mountains, purple-orange twilight skies, gentle surf, and simple seating—with no elaborate house, forced concluding dialogue, final narration, or countdown. Visitors arrive organically and may linger indefinitely, revisit earlier worlds, or listen to optional local music playback.
8. **World 06 — Outside the Delivery Zone (M14)**: An optional humorous secret food street tucked behind an unmarked boundary—inspired fondly by shawarma stands, Corner House DBC desserts, and Kebab4You—using strictly original signage and storefront names with zero commercial affiliation.

## 4. Gameplay, Controls, and Accessibility

- **Movement & traversal**: First-person movement with desktop pointer lock or drag-look fallback, accessible touch controls (`MoveStick` and drag look), jumping and believable movement physics (`M08`), and localized directional/variable gravity (`M11`).
- **World persistence**: Environmental choices persist cleanly in versioned `localStorage` and can branch experience without ever soft-locking or blocking arrival at the definitive beach ending.
- **Tension without combat**: Mostly uninhabited spaces evoke psychological and existential awe (and mild unease) via scale, silence, sound, and transient human silhouettes—no combat, weapons, or jump-scare monsters.
- **Photography mode**: Lightweight local viewfinder (`KeyP` / Pause menu / Touch `Photo`) hides nonessential HUD chrome, renders on demand without persistent WebGL backbuffers, saves local PNG images cleanly without external uploads, and reuses seamlessly across worlds.
- **Fourth-wall discipline**: Any fourth-wall moments stay strictly inside the fictional instrument/simulation frame and never spoof operating-system or browser security warnings or access personal device data.
- **Accessibility**: Reduced-motion preference disables head bob, forced camera rolls, flashes, and rapid cuts; full semantic HTML Archive fallback preserves narrative access even if WebGL is lost or unavailable; mute and caption/status support cover meaningful audio cues.

## 5. Musical Identity and Interactive Sound

- **Musical direction**: Original psychedelic, alternative R&B, electronic, and retro synth-pop compositions shaped broadly by the emotional warmth, dynamic contrasts, shimmering synths, and expressive guitar textures heard across *Eventually*, *E85*, *Runaway*, *American Wedding*, *Hurry Up Tomorrow*, *All of the Lights*, *Starboy*, and *Blinding Lights*. **Zero** melodies, stems, lyrics, or commercial recordings may be copied or quoted.
- **Acoustic integration**: Guitar and lush psychedelic production anchor key sequences, blending deliberate silence, ambient drones, environmental spatial foley, gradual harmonic builds, and occasional passages of overwhelming intensity.
- **Local interactive music (`M15`)**: Plan a lightweight client-side Web Audio instrument/loop studio (basic synth/guitar voices, rhythm patterns, local recording/playback, and optional beach listening mode)—not a full commercial-grade DAW.
- **Verification**: Audio output stays gesture-gated, muted by default where required, bounded cleanly inside graph budgets, and disposed on pause, blur, visibility loss, or world unload.

## 6. Engineering Baseline and Budgets

- **Hardware targets**: High targets cinematic 1920 × 1080 at 60 FPS on the HP Omen RTX 5060 Laptop GPU (8 GB VRAM, Ryzen 7 reported 8000 HX series, 16 GB RAM, 1 TB SSD). Low targets at least 30 FPS on the Intel HD Graphics 4400 development system (i5-4210U, approximately 8 GB RAM, Ubuntu). Confirm both with the respective GPU active. See the [technical plan](TECHNICAL_PLAN.md#production-hardware-targets).
- **Rendering architecture**: One mounted heavy scene at a time; React + TypeScript shell and session state separated from `useFrame` per-frame physics/camera loops; original and permissively licensed local assets; zero mandatory external APIs or runtime accounts.
- **Publication filter**: Private/unapproved local drafts (e.g., local development previews) remain isolated via build-time guards and verified absent from production outputs.

## 7. Roadmap (Milestones 08–16)

- **M08 (Implemented)**: Multi-world architecture, world lifecycle coordinator, portal transitions, checkpoint persistence, jumping/traversal physics, and World 01 (*Memory Tide*) architectural blockout.
- **M09**: World 01 — *Memory Tide* (stepwell/courtyard architecture, ripple shaders, memory fragments).
- **M10**: World 02 — *Cold Storage* (frozen archives, thawed prototypes, unresolved ideas).
- **M11**: World 03 — *The Anomaly* (midnight streetscape, light drizzle, directional gravity, alternate-reality glimpses).
- **M12**: World 04 — *The Singularity* (mathematical/musical experiments and the multidimensional crossing).
- **M13**: *The Void* and World 05 — *The Unwritten Frontier* (quiet expanse and open beach finale).
- **M14**: World 06 — *Outside the Delivery Zone* (optional secret food street).
- **M15**: Original soundtrack integration and lightweight interactive Web Audio music studio.
- **M16**: Full-journey integration, publication clearance, hardware benchmarking across all worlds, and release preparation.

*(Post-release optional expansions such as multiplayer, expanded cooking systems, or detailed racing physics remain outside initial release scope.)*
