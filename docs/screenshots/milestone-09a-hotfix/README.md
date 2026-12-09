# Milestone 09.1.1 — Memory Tide Collision & Structural Hotfix Evidence

Matched captures verify both fixes in **World 01: *Memory Tide*** against the M09.1 baseline (`46e8b39`):

1. **Central Pavilion Stairwell & Ceiling Collision**
   - `stair-after-bottom-up.png` — Unobstructed sky-lit stairwell opening above the 16-step eastern staircase after converting `addRoofCornice` (`kit.ts`) from full-span plates into a hollow perimeter cornice ring, replacing the continuous 2F flagstone plate with split slabs outside `[2.15..3.45, -2.84..+2.60]`, and adding `world.floors` finite-`minY` underside clamping in `ceilingClearanceY` (`collision.ts`).
   - `stair-after-top-down.png` — 2F upper-storey gallery looking south down the open stairwell shaft with the U-shaped turned-baluster guardrail (`X = 1.98 / 3.62`, `Z = 2.55`).
   - `stair-after-side.png` — Side elevation showing clear riser stepping and open overhead clearance without slab clipping.

2. **Grounded Rooftop & Distant Chhatris**

| View | Baseline (`46e8b39`) | Hotfix (`M09.1.1`) |
| --- | --- | --- |
| South-East colonnade corner | `01-before-se-corner-chhatri.png` (SE chhatri floating at `[+17.2, 5.42, 18.5]`) | `01-after-se-corner-chhatri.png` (floating corner chhatri removed) |
| South-West colonnade corner | `02-before-sw-corner-chhatri.png` (SW chhatri floating at `[-17.2, 5.42, 18.5]`) | `02-after-sw-corner-chhatri.png` (floating corner chhatri removed) |
| East colonnade roof seating | `03-before-east-colonnade-to-se.png` | `03-after-east-colonnade-to-se.png` (roof slab `y = 4.76` seated flush on capitals; South Gateway chhatris visible atop roof) |
| South skyline & distant `Z = 58` sanctuary | `04-before-south-to-z58.png` (`[-2.5, 4.8, 58]` chhatri floating above horizon) | `04-after-south-to-z58.png` (`[-2.5, 4.8, 58]` supported by solid `5.4 × 5.3 × 5.4 m` sandstone tower base) |
| South-West skyline | `05-before-south-to-sw-chhatri.png` | `05-after-south-to-sw-chhatri.png` (grounded corner & South Gateway composition) |
| South Departure Gateway rooftop chhatris | — | `06-after-south-gateway-chhatris.png` (repositioned corner chhatris `[-4.2, 5.42, 18.4]` and `[+4.2, 5.42, 18.4]` seated cleanly on South Gateway roof) |
