# Milestone 06 captures

Captured through the playable Receiver on Chrome 157 at Low quality. The desktop views use the production preview at 960 × 600. The touch screenshot uses a 430 × 800 emulated touch viewport.

| Capture | What to look for |
| --- | --- |
| [Workstation](workstation.png) | Human-scale objects under the desk lamp, with the receiver face and loose work surfaces still visible |
| [Physical deck](physical-deck.png) | Layered card edges and weathered red back in front of the console |
| [Shuffle](deck-shuffle.png) | Five readable cards, the arrangement count and the reshuffle control |
| [Postcard](postcard.png) | An original shoreline and a brief memory fragment |
| [Cultural archive](cultural-archive.png) | Generic catalogue cases and plainly typeset titles |
| [Interest objects](interests.png) | A pawn, notation and generic racing telemetry on the wall board |
| [Receipt](receipt.png) | Thermal paper emerging from beneath the receiver |
| [Discovery archive](discovery-archive.png) | Five personal records available alongside earlier progression |
| [Touch inspection](touch-deck.png) | The deck panel at a narrow viewport |

The development letter screenshot is saved locally as `private.local/letter-preview.png` and ignored by Git while the letter awaits approval. To regenerate it, run the letter test against the development server.

```sh
ARTIFACT_PREVIEW=1 M06_CAPTURE=1 PLAYWRIGHT_CHROME=1 PLAYWRIGHT_NATIVE_GL=1 \
  npm run test:e2e -- -g 'previews the pending letter'
```

## Frame intervals

Chrome 157.0.8103.78 used ANGLE with Mesa Intel HD Graphics 4400 on the i5-4210U running Ubuntu 26.04.1 LTS with the `schedutil` CPU governor. Low quality produced an 816 × 510 drawing buffer at DPR 0.85. The sample near the deck reported 23 draw calls and 25,726 triangles. Its artifacts share the existing prop draw.

| Activity | Median | 95th percentile |
| --- | --- | --- |
| Corridor-to-workstation exploration | 16.7 ms | 16.8 ms |
| Deck inspection with repeated shuffles | 16.7 ms | 16.8 ms |

Each sample covers 120 browser animation frame intervals. The inspection canvas renders on demand while the HTML card faces update. These short samples match the M05 median at the same viewport. A sustained route and audio balance check on laptop speakers remain playtest tasks. [Raw measurements](performance.json)
