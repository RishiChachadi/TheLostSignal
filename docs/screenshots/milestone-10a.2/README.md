# M10A.2 · Archive interior and restoration

![The archive work desk and mountain windows](12-cinematic-archive.png)

Cold Storage builds on the owner-accepted M10A.1R landscape at `c67c38c70c7495ce6f77fda1e8f819839651f02d`. The new interiors concentrate activity at a wood workbench, a recorder and take-sheet station, and a guitar corner. A partially populated drift bridge, handling labels, mugs and pencilled records suggest ongoing work. The vault has a cooler temperature palette, different fixtures and frost-banded cases. Through the terrace glazing, the shelves and small equipment read against the interior light.

## Matched production evidence

The baseline and final builds use the same playable standing poses, reduced motion and a 1280 × 720 viewport unless noted. The motion preference holds the reels still in the capture run. The capture harness positions the camera at floor coordinates checked against the actual furniture and ceiling bounds. It uses the game's normal keyboard, touch and photography actions.

| View | M10A.1R | M10A.2 |
| --- | --- | --- |
| Archive entrance | [Before](baseline-c67c38c/01-archive-entrance.png) | [After](01-archive-entrance.png) |
| Main archive | [Before](baseline-c67c38c/02-main-archive.png) | [After](02-main-archive.png) |
| Restoration bench | [Before](baseline-c67c38c/03-restoration-workstation.png) | [After](03-restoration-workstation.png) |
| Reel-to-reel deck | [Before](baseline-c67c38c/04-tape-recorder.png) | [After](04-tape-recorder.png) |
| Guitar and amplifier | [Before](baseline-c67c38c/05-music-corner.png) | [After](05-music-corner.png) |
| Blueprints and electronics | [Before](baseline-c67c38c/06-blueprints.png) | [After](06-blueprints.png) |
| Frozen vault | [Before](baseline-c67c38c/07-vault.png) | [After](07-vault.png) |
| Windows from the terrace | [Before](baseline-c67c38c/08-exterior-windows.png) | [After](08-exterior-windows.png) |
| Mountains through the archive glass | [Before](baseline-c67c38c/09-window-mountains.png) | [After](09-window-mountains.png) |
| Restoration response | [Original one-step response](baseline-c67c38c/11-restoration-complete.png) | [Active](10-restoration-active.png) · [Completed](11-restoration-complete.png) |
| Preset comparison | [Low](baseline-c67c38c/preset-low.png) · [Standard](baseline-c67c38c/preset-standard.png) · [High](baseline-c67c38c/preset-high.png) | [Low](preset-low.png) · [Standard](preset-standard.png) · [High](preset-high.png) |
| 390 × 844 mobile interaction | [Before](baseline-c67c38c/14-mobile-inspection.png) | [Inspect then activate](14-mobile-inspection.png) |

The [archive desk](12-cinematic-archive.png) and [restoration deck](13-cinematic-records.png) images are HUD-free PNGs exported through the in-game photography control. The running sequence was also exercised in the touch context to completion. [Final capture metadata](capture-metadata.json) · [Matched baseline metadata](baseline-c67c38c/capture-metadata.json)

## Concept assessment

The reel deck, articulated lamp, guitar outline and grouped shelving now read clearly at normal distance. Warm wood and practical fixtures make the archive more inviting, and the blue vault reads as a working cold room. The concept is denser and more weathered, with broader uninterrupted glazing and fine marks on walls, paper, and hardware. The preserved floor plan splits the shelf and desk focal points, so several views are needed to show the concept's arrangements. Tiny labels are legible in close views. The near views still show simplified binder and case edges, and the ambient audio is sparse synthesis. The terrain and outdoor circulation carry forward from the approved pass. [Approved interior](../../../concept-art/cold-storage/02-interior.png) · [Approved kit](../../../concept-art/cold-storage/05-modular-assets.png)

## Restoration and continuity

Inspect the frozen reel and use the same accessible control to start the deck. Over 6.4 seconds the task light brightens, frost dissolves and the reels take up tape. The machine stops at the damaged splice and saves the fictional surviving fragment under the inherited `cold-restoration-bench` ID. Pausing, resetting or changing worlds cancels the transient sequence. Existing saves recover the same Archive entry, including an optional original 10.85-second audio fragment and a textual description. Playback starts muted when Station Sound is off and pauses when the Archive closes or the page hides. The optional original guitar voicing can be replayed on inspection. Mechanism cues, interior hum, occasional creaks and muffled wind use the existing mute and audio cleanup path. [Design and route](../../COLD_STORAGE_DESIGN.md) · [Asset register](../../ASSET_REGISTER.md)

## Intel HD Graphics 4400

Native browser timings use Chrome on the i5-4210U and verified Intel HD Graphics 4400 renderer, with reduced motion enabled. The Low run walks repeated legs of the restoration room, archive, vault and terrace for five minutes. Standard and High use shorter stationary samples from the main archive pose. Measurements report presentation intervals and estimated WebGL buffer/texture storage, excluding the compositor and driver padding.

| Preset / sample | Frames | Median / p95 / p99 | Draw calls / triangles | Geometries / textures | Buffers / textures and targets | Local transfer | Navigation / first live diagnostics |
| --- | ---: | --- | --- | --- | --- | ---: | --- |
| Low · 300.0 s walkthrough | 15,909 | 16.7 / 33.3 / 33.4 ms | 22 / 45,402 | 22 / 8 | 2.96 / 14.83 MiB | 828 kB | 494 / 1,591 ms |
| Standard · 10.0 s archive | 267 | 33.4 / 50.1 / 66.7 ms | 22 / 70,550 | 22 / 16 | 3.84 / 20.50 MiB | 2,004 kB | 279 / 4,560 ms |
| High · 10.0 s archive | 233 | 49.9 / 66.7 / 83.3 ms | 20 / 330,482 | 20 / 18 | 7.96 / 28.75 MiB | 2,004 kB | 427 / 3,794 ms |

Low averaged 53.0 FPS with a 1088 × 612 drawing buffer. Geometry and draw counters use the matched main-archive pose at the sample boundaries. The benchmark repeats real walking legs by resetting to playable waypoints between them. Standard and High use a 1280 × 720 drawing buffer. Their figures are Intel compatibility observations. The listener fetches the separate 27,034-byte recording when playback is requested. [Benchmark JSON](benchmark.json) · [Production build fingerprints](build-fingerprints.json)

To reproduce on Ubuntu with Chrome, run the production build and serve it on loopback. Then run the capture harness.

```sh
npm run preview -- --host 127.0.0.1 --port 4185
# In a second terminal
node scripts/cold-storage/capture.mjs http://127.0.0.1:4185 /tmp/tls-archive-captures --interior
node scripts/cold-storage/capture.mjs http://127.0.0.1:4185 /tmp/tls-archive-bench --interior --benchmark
```

## Gameplay and resource stability

The Cold Storage production regression exercised cancellation before the write, completed restoration, Opus playback after save reload, staircase traversal, photography and bench observation. Ten round trips to Memory Tide held Cold Storage at 25 geometries / 8 textures and Memory Tide at 17 / 6, sampled at their settled return spawns. Threshold input to the first destination diagnostics took 923–3,874 ms into Cold Storage and 713–1,625 ms into Memory Tide on Intel. The browser check recorded no warnings or errors. [Transition JSON](transition-cycles-low.json)

## Delivery and review

TypeScript, 88 Vitest tests and the production build passed. The 22 applicable native Playwright cases passed across the main run and two targeted reruns. Ten opt-in benchmark, capture, audio or development-preview tests were skipped. The corrected reruns keep the Memory Tide portal prompt check outside its walk-through zone and read the Receiver HUD pitch independently of the draw-call counter. The NVIDIA 1080p/60 target and the Windows launcher await the Omen playtest. The portable bundle uses the existing localhost launcher and contains the verified production build. [Launch and benchmark procedure](../../OMEN_PLAYTEST.md)
