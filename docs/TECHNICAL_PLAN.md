# Receiver technical plan

## Runtime

Vite serves a React interface around one React Three Fiber canvas. The renderer uses Three.js WebGL 2 in low-power mode. Native pointer lock and touch controls write to the same input record. The frame loop reads input, updates the player, and casts an inspection ray from the eye. React handles the entry, play, pause, settings, and archive flows. There is no separate store dependency.

The floor is a union of rectangles. A 0.27 m half-width player footprint must remain on the union and clear of axis-aligned obstacles. The solver moves along each axis in substeps for wall sliding and resistance to tunneling. The player remains at a fixed floor elevation with an eye height of 1.70 m. A separate ray against inspection bounds and occluders uses the nearest visible hit within 2 m. Render meshes add detail independently of these simplified shapes.

The active canvas draws every frame in play, on demand at entry and in menus, and suspends when the document is hidden. It uses a cold hemisphere light, a directional fill, one warm desk spotlight, and distance fog. Static geometry is merged by material and location, with independent vertical bands for the stair and a separate far-structure batch. Two 128 × 128 generated maps supply concrete and wood variation. The sky and planet use lightweight procedural shading, and a single textured annulus supplies the ring bands. Nothing in the reference directory is fetched at runtime.

## Coordinate map

Coordinates are in metres. Origin is the center of the main slab on its surface. Positive X points east, positive Y points up, and positive Z points south. Values in the center column use `(X, Y, Z)`.

| Element | Center or reference point | Extent or orientation |
| --- | --- | --- |
| Main floor | (0, 0, 0) | X −6 to 6, Z −4.5 to 4.5 |
| North observation bay | (0, 0, −4.88) | X −2.3 to 2.3, extends to Z −5.25 |
| Entrance corridor | (−8.25, 0, 3.53) | X −10.5 to −6, Z 2.55 to 4.5, connects at the southwest corner |
| Player spawn | (−7.35, 1.70, 3.47) | Eye position. Yaw −π/2 faces east, pitch 0 |
| West wall | (−5.8, 1.9, −0.98) | Ends at the corridor opening |
| South wall and exit | Z 4.32 | Exit opening spans X 2.1 to 4.4 |
| North and east parapets | Outer slab perimeter | 0.9 m bodies with caps. Collision follows the parapet footprint |
| Western overhead slab | (−2.85, 4.13, −0.2) | 6.3 × 9.4 m footprint, underside at Y 3.75 |
| L-shaped partition | (−1.77, 1.35, 2.62) and (0.47, 1.35, 0.92) | Route around the east end to reach the cabinet and exit |
| Desk | (−4.96, 0.78, −0.77) | 1.15 × 2.26 m footprint |
| Receiver | (−5.07, 1.16, −1.33) | Faces east |
| Chair | (−3.52, 0.47, −0.24) | Faces the desk |
| Archive cabinet | (−0.22, 1.03, 3.87) | Faces north |
| Sealed exit | (3.25, 1.29, 4.31) | Faces north |
| Floor cables | From (−5.44, 0.019, −0.57) below the desk, around the L partition, to (5.52, 0.019, 1.65) | Five lanes feed into a deck service box. The exterior run starts below the parapet |
| Nearest exterior piers | X/Z (−9.6, −10.5), (3.5, −14.7), (16.4, −14), (23, −2.8) | Layered piers roughly 59 to 76 m high |
| Suspended spiral stair | Axis X 11.2, Z −8.9 | 2.02 to 4.48 m tread radii. Runs from roughly Y −23 to 23 |
| Ringed planet | (−12, 24, −227) | 35 m sphere radius and 73 m outer ring radius |

## Graphics settings

Low caps DPR at 0.85, Standard at 1, and High at 1.4. Each also respects native DPR and adapts to a drawing-buffer budget of roughly 1.85 million pixels on large windows. A higher setting may produce the same resolution on a low-DPR display. The optional debug overlay reports the rendered camera’s position and viewing angles, draw calls, triangles, and effective DPR. It updates four times per second.

## Hardware benchmark checklist

1. Use a production build via `npm run build` and `npm run preview`.
2. Record OS, Chromium version, the WebGL renderer from browser GPU information, power mode, viewport, and DPR. Confirm the integrated graphics renderer is active for a hardware benchmark.
3. At Low quality, enter, walk the corridor and archive route, inspect the three objects, then face the exterior for at least 20 seconds. Record draw calls and triangles with the debug overlay. Capture a browser performance trace with debug disabled and record median and 95th-percentile frame time.
4. Repeat at Standard and resize the window. Check that Escape, tab changes, reset, and graphics recovery leave the game usable.
5. Report the viewport, graphics profile, renderer, and actual measurements together. Keep software-rendered observations distinct from the target integrated-GPU benchmark.

## Milestone 01 verification

The production HTML, CSS, JavaScript, and favicon total about 322 kB after gzip estimates. Chrome 157 rendered the Low profile at 0.85 DPR using ANGLE with SwiftShader. Two views at a 960 × 600 viewport submitted 7 and 20 draw calls and roughly 16,000 and 20,900 triangles. These are view samples, and the integrated-GPU frame-time benchmark is pending.

TypeScript, 16 Vitest checks, the Vite production build, and four Playwright smoke tests passed. The browser suite used the production preview and covered pointer lock, resize, pause and resume, reset, settings persistence, all three inspections, touch input, and WebGL context recovery. The pointer-lock smoke test recorded no browser console warnings or errors.

## Milestone 01.1 verification

TypeScript, 20 Vitest checks, the production build, and five Playwright tests passed. Browser input tests turned the rendered camera while walking, while strafing along a wall under pointer lock, and while moving with the touch thumbstick. Each of the three inspection prompts and placeholder messages was verified before and after a pause and resume.

At spawn with the same 960 × 600 viewport and Low profile, Chrome with SwiftShader submitted 19,360 triangles across 20 draw calls, down from 20,902 triangles across 20 calls. The cable meshes and mounts use 5,788 triangles in total and share the existing prop and exterior cable batches. No frame-time measurement was taken.

## Milestone 02 visual verification

The four fixed camera views, before-and-after captures, raw counters and native Intel timing samples are in the [Milestone 02 comparison](screenshots/milestone-02/README.md). The QA page renders the same Receiver scene and sits outside the game’s production entry point. Camera positions and quality settings are fixed in the capture source.
