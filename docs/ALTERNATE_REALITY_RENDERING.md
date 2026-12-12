# Windows into other lives

[Prototype from the crossing](screenshots/milestone-11.2/prototype-a.png) · [Reverse angle](screenshots/milestone-11.2/prototype-b.png) · [Final street](screenshots/milestone-11.2/commercial-high.png)

## Why the glass is empty

The first experiment placed the listener, turntable, stool and sleeve rack behind one opening. Looking back from the far jamb changed their overlap. That was enough to keep ordinary perspective and the street depth buffer. The final placement brings the chair closer to the glass so the listener is visible on approach. The apartment has a raised dining area to keep the table above the foreground railing.

| Approach | Decision for this street |
| --- | --- |
| Local 3D with the player camera | Use for rooms. Ordinary projection gives off-axis parallax and correct overlap with the reveals, equipment and furniture. Each facade has enough unused depth. |
| Off-axis render texture | Reserve for spaces that must overlap. Each visible pane would require a second camera, clipping, image budget and a reflected viewpoint policy. |
| Layered parallax | Use real foreground trim and a procedural distant layer for the sea and stars. Screen-aligned layers alone would expose gaps at grazing angles. |
| Offline animated plate | A fixed camera would bind the furniture to one perspective and introduce media decode and playback costs. |

## Construction

1. Define the glass centreline, storey base, sill, clear width and height in `glimpses.ts`. The front faces the road. Place a volume blocker for the building in `market.ts`. Inspection bounds sit just in front of the envelope.
2. In `storefronts.ts`, cut the opening with four separate wall panels. Opaque returns, trim, a floor, side walls and a rear closure contain the contents. A thin transparent surface writes no depth. The figures never participate in collision.
3. Author the room in metres in `rooms.ts` with local −Z pointing inward. Merge baked vertex colours into one static mesh per room. Keep the moving forearm or serving dish separate. For distant views a shader uses the fragment position and current camera position to vary the view through the recess. The sea and stars have finite backgrounds and stylized motion.
4. `Windows.tsx` tests distance, facing and conservative aperture spheres against the camera frustum. Include a sphere mirrored across road Y = 0 so looking down can retain a reflection. Both reading-room jambs are projected to the alley mouth in plan to skip the room when neither edge nor the span between them can be seen. The depth buffer handles occlusion inside those bounds. This does not detect every completely occluded room before submission.

## Budgets and lifetime

The window system owns **zero render targets**. Standard and High reuse the street's single planar reflection at 512 × 288 and 1024 × 576 respectively. The mirror camera sees the same geometry. No room starts another render. Low uses the existing analytic light streaks. The transparent panes can remain visible against a dim backing when contents are culled.

Use `/?preview=anomaly&windows=low`, `standard` or `high` to pin the window budget independently of keys 1–3. The default follows the environment. Low simplifies curved surfaces. Near animation updates are capped at 12, 24 and 48 Hz respectively. The cap drops to 6 Hz beyond 9 m. Poses freeze beyond 16 m or with reduced motion. At 26 m the contents disappear. Moving the player always changes perspective. Visible water and sky still shade each frame even with a frozen clock.

Geometry is built once per detail selection and kept available during the visit. The room builder disposes source pieces after merging. Cleanup releases static and moving buffers, Fiber releases declarative materials and planes, and WetStreet disposes the shared reflector on replacement or exit. Escape unloads the street while the canvas and archive survive. Hidden documents stop frame submission. See [measurements and lifecycle](screenshots/milestone-11.2/README.md).

## M11.4 reuse

Reuse aperture data, the mirrored visibility test, independent budgets and the inspection contract. If the view must occupy another coordinate system, map the eye through the frame, clip at the destination plane and test both jambs and the reflected view. Profile one bounded target before increasing concurrency. Crossing a plane, transferring player velocity and changing gravity remain outside this implementation.
