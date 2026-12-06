# THE LOST SIGNAL — Creative and technical design bible
Version 1.0 · Proposed design, not implemented

## North star
A surreal first-person web exploration experience that reconstructs a real person's incomplete transmission. The environment is the interface. Curiosity, rather than completion or scoring, motivates play. Atmosphere: awe, isolation, unease, warmth and occasional absurdity. Narrative remains sparse and ambiguous. A complete core visit should take roughly 10–15 minutes; a short visit is valid too. No combat, forced quests, copied movie assets, live AI dependency or résumé-first layout.

## World rules
- Observation changes reality: authored state changes occur when a visitor examines an object and subsequently turns away or returns.
- Memory changes time: recovering fragments changes one or more environments; chronological dates stay factual.
- Curiosity changes gravity: connecting interests unlocks a small impossible architectural transformation. This is fictional, not presented as real physics.
- All optional secrets remain optional. Ordinary personal information is accessible through a semantic HTML archive.

## Core loop
Enter → notice → approach → inspect → discover a fragment → experience a meaningful transformation → choose another direction. A quiet archive indexes discoveries; no points, completion pressure or mandatory collecting. The final room is available after two core discoveries, with an accessible direct route. Visitors can leave or reset at any point.

## World and story beats
1. Receiver / arrival: a narrow concrete listening station, distant light, silent radio. Initial transmission: `EARTH / 2026 / PARTIAL SIGNAL`. A single interaction tunes static into a recognizable waveform and opens the first route. The observer sees an enormous dark object through an aperture. Start within 30 seconds, not a long cinematic.
2. Memory Tide: black shallow water, isolated warm-lit ordinary objects, an impossible horizon. Inspecting a memory causes a localized ripple and reveals a small text/photo/audio fragment. Three memories for launch, owner supplied and approved. Returning after discovery changes the position of a distant doorway, not the factual content. Implement as a flat reflective-looking plane with shader ripples and a baked sky; no expensive live planar reflections on low quality.
3. Cold Storage: suspended translucent slabs hold failed or unfinished prototypes. An object thaws to expose an error, attempted fix and lesson. Example candidate: exhausted API credits during a hackathon; verify owner wording. Other entries require evidence and approval. Use opaque low-quality material fallback, not multilayer refraction.
4. Anomaly: an impossible corridor links interests. View-dependent portals and authored room swaps create a surprising return path. A signal can become music, an equation can become geometry. One first-person gravity illusion at launch; no arbitrary rotating camera or forced disorientation.
5. Singularity / collision chamber: a dark sphere with a luminous slit, floating physical inputs. Visitor inserts two interest tokens; a deterministic mapping creates a short playable experiment. Initial combinations: mathematics + electronics → waveform sculpture; AI + art → evolving shape; sound + geometry → resonant form (interests beyond known projects need owner confirmation). Ship three handcrafted outcomes rather than dozens of shallow ones. Seed controls optional sculpture export.
6. Unwritten Frontier: incomplete architecture at the edge of space. Potential interests and future experiments are clearly speculative. Visitor can send a local-only fictional reply to the recovered signal; no public posting or backend by default. Ending: `SIGNAL STILL ACTIVE`.
7. Shawarma anomaly / optional secret: an ordinary warm-lit food counter behind an unmarked maintenance hatch, absurdly intact in the void. A rotating low-poly shawarma, tiny grill ambience, a receipt stamped `EARTH / HUMAN COMFORT / SHAWARMA`. Optional inspect action reveals a short owner-written personal note. No stereotypes, fabricated favorite shop or forced puzzle. The contrast is the joke. A tiny food-counter prop in the receiver is sufficient for v0.1; full room later.

## Navigation and controls
Receiver is a hub; Memory Tide, Cold Storage and Anomaly connect back to it. Anomaly leads to Singularity; Frontier is an optional coda. Shawarma hatch branches from Receiver. Rooms appear contiguous via dark doorways, fades and scene swaps; use one mounted active heavy scene at a time. Always allow back to hub, reset position, escape mouse lock and open archive. Desktop: WASD/arrows, mouse look with user-triggered pointer lock, E/click interact, Esc pause/release, Tab or visible Archive button (do not intercept Tab navigation in HTML). Mobile: touch joystick, drag look, interact button, optional tap-to-move/room selector. Reduced-motion: no head bob, forced camera rolls, flashes or rapid cuts. Adjustable sensitivity/FOV, subtitles, mute, high-contrast interaction cue and keyboard accessible text archive.

## Art direction
Palette: void #0B0D10, bone #E6E0D4, amber #D6A66D, cold #627B91, rust #913E29. Amber = recovered human presence; cold light = machine; darkness = absence. Materials: rough concrete, oxidized copper, frosted glass, matte ceramic, worn paper. Use negative space, architectural scale, restrained typography, asymmetric layouts, one hero light per room. Avoid generic purple-blue cyberpunk, HUD clutter, starfield overload and lens flare abuse. Mix geometric brutalism with organic impossibilities. All visual refs guide mood only. Create original assets and music; document provenance/licenses.

## Audio and writing
Original minimal sound: low drones, relay clicks, water droplets, distant granular signals, paper handling, grill hiss in secret. Audio starts only after an explicit interaction; provide mute and captions for meaningful audio. Use no copyrighted film score or recreated recognisable melody. Text fragments: ideally 20–70 words, concrete detail before reflection, minimal lore. Machine lines terse; personal text in the owner's own voice. No invented memories, opinions, family details, screenshots or achievements. Approve what is public. No voice impersonation by default.

## Content model
Each fragment: id, title, category, date or null, factual story, reflection, artifact asset, alternative text, source/link (optional), access level, approval status, room, trigger, transformation id. Candidate content: EdgePulse telemetry packet and sequence tracking; SpoilSense hardware; Sanket emergency-alert prototype; LabLink scheduling and AI quota lessons; NeuralLab learning; mathematics/debate experiences; ordinary memories, interests, cultural favorites, and future questions. Project status and evidence must be checked. Never treat speculative interests as confirmed personal biography. Draft/private content must not be included in client bundles or public assets.

## Engineering
Vite + TypeScript + React, Three.js / React Three Fiber, Drei where useful, Zustand for game state, CSS/HTML for accessible UI, Web Audio, Vitest and Playwright. WebGL2 baseline where supported, no mandatory WebGPU. Use straightforward collision bounds and raycast interactions first; optional physics library only if needed. Scene manager loads rooms on demand; avoid duplicate canvases and dispose unloaded resources. Use deterministic transformations, state-machine events and seedable procedural geometry. Versioned localStorage for discovered IDs, quality, audio and accessibility settings; no accounts, tracking or external API by default. App must handle storage failures, context loss, loading errors, pointer-lock denial and unsupported GPU with archive fallback. Deployment only after owner approval.

### Proposed repository
```
README.md
AGENTS.md
docs/CREATIVE_BIBLE.md
docs/CONTENT_INVENTORY.md
docs/ASSET_REGISTER.md
docs/TECHNICAL_PLAN.md
src/game/core/          # input, camera, collision, scene lifecycle
src/game/worlds/        # receiver, memory, storage, anomaly, singularity, frontier
src/game/interactions/  # inspection, doors, signals, transformations
src/game/rendering/     # shaders, quality, shared materials
src/game/audio/
src/game/state/
src/content/            # public approved fragment data only
src/ui/                 # archive, settings, overlays, fallback
public/assets/
tests/
```

## Provisional performance budgets
Initial playable payload <= 5 MB compressed (target, measure actual); subsequent room <= 5 MB transfer target. Low quality target sustained 30 FPS on owner's laptop if WebGL is supported; 60 FPS target on stronger devices. Initial room budget ~100k visible triangles, ~60 draw calls as starting targets, revised using real measurements. Low DPR 0.75–1, high max 1.5 initially. Reuse geometry/materials, bake light/shadows, use instancing and compressed GLB/textures where supported. No live global illumination, costly multipass reflections or volumetric fog on low. Use original pre-rendered sky/environment plates and shader tricks for cosmic spectacle. Stop render loop when page hidden; release input on blur. Do not claim performance until tested on real hardware.

## Milestones and gates
0. Creative preproduction: approve world map, one style frame per core room, content boundaries, asset register and three interaction storyboards.
1. Greybox: receiver + short corridor, camera, collision, desktop/mobile controls, archive and pause. No polish. Gate: usable navigation, keyboard access, resize, error fallback.
2. Vertical slice: polished receiver, one radio interaction, one memory, one reality transformation, a shawarma hint. Gate: a new visitor understands how to move and inspect; frame-time and payload recorded on laptop. Freeze style only after this test.
3. Main experience: memory and cold storage, anomaly, three handcrafted collisions and frontier. Gate: no softlocks, routes reversible, approved factual content only.
4. Polish: original audio, optional food counter, seeded artifact export, cinematic transitions, accessibility, quality ladder and mobile testing. Gate: browser tests, real device tests and short visitor playtests.
5. Release: private preview first; check no secrets or private content, license register, screenshot review, owner approves public deployment. Keep previous version available for rollback.

## AI workflow
ChatGPT: creative director, interaction specs, critique and copy support. Gemini: alternative visual language, concept image analysis, storyboards, comparative reviews; check actual output capabilities and licenses. Image generation: original style frames and texture references; no direct film recreation. Blender/procedural code: geometry and final assets; cloud tools optional, separate quota. Codex: sole implementation agent, small scoped tasks, tests and perf reports; commit at every verified milestone. Use a single design bible and record deviations in decision log. Optional independent reviewer after vertical slice. No automatic runtime LLM or paid asset API.

## First Codex task (after approval)
Read the approved design bible. Implement only milestone 1 in a new local project. Produce a simple greybox receiver and corridor with stable first-person movement, raycast interaction, collision, pause, touch controls, and an HTML archive fallback. Do not create other worlds, add external API calls, publish, or generate heavy assets. Include unit tests for state transitions, an end-to-end smoke test, documented setup, and a manual hardware benchmark checklist. Report changed files, test results, unverified items, and the next smallest milestone. Keep code modular and explain non-obvious rendering or input decisions. Stop at milestone gate.

## Approval questions (not blockers for design)
Personal memories and photos to publish; confirmed interests beyond engineering; visual tone of human memories; whether the experience should remain private; owner-approved name and personal links. Default: private/local and placeholders for unapproved content.

## Technical references
- https://threejs.org/docs/pages/PointerLockControls.html
- https://r3f.docs.pmnd.rs/advanced/scaling-performance
