# Milestone 01 decision log

## Spatial interpretation

The floor plan governs the 12 × 9 m slab, southwest entrance, solid west and south boundaries, north and east parapets, and the eastern stair. The hero view governs the warm desk against the cold monumental view. The reverse view governs the cabinet and exit finishes and their relationship to the passage. The repository supplied the references as PNGs directly in `concept-art/`.

The floor plan shows an angular workstation. The greybox desk is aligned to the west wall with a compact chair envelope and clearance around its north and east sides. The shallow north lookout uses a rectangular bay with continuous caps. The internal return has full-height collision at player scale, with a broad route around its open east end. The reverse view compresses the corridor, cabinet, and door into one sightline. In play, the west approach and exit face follow the floor plan. The exit sits within the south wall as a sealed metal panel.

The staircase is shifted northeast of the slab so it reads from the entry preview and observation bay. Its landing has a visible gap from the playable floor. Segmented piers, suspended cables, and the angled distant frame are simplified from the hero image. The planet and sky are procedural, with restrained rings and sparse stars. The reference's chipped surfaces, layered construction detail, soft shadows, and atmospheric light shafts are deferred to the vertical slice.

## Runtime choices

- Used React Three Fiber 9 with React 19 and Three.js r182. R3F 9 uses Three's Clock internally. r182 avoids the deprecation warning issued by r183 for that call.
- Used a rectangle-based collision solver and a short inspection ray. The small static floor plan does not need a physics engine. Native pointer lock and shared touch input keep the input stack small. The scene has no Drei or Zustand dependency.
- Escape, focus loss, and pointer-lock loss clear input. Reset restores the original position and view direction while paused. Resume is a separate user gesture.
- The cabinet and the HTML archive use authored placeholder text. The receiver provides a carrier status, and the exit has one locked-state message. The playable environment ends at the Receiver.
- Resolution adapts to the viewport pixel budget. Rendering uses a single cold fill setup and warm practical light without shadow maps or post-processing.

## Next gate

Milestone 02 should validate the Receiver on the target integrated GPU, then turn its placeholder into one clear tuning interaction connected to one memory and one authored environmental change. The hardware trace and a first-time visitor playtest should inform the final art pass.

## Milestone 01.1

The original build accepted simultaneous keyboard and mouse events under Chrome pointer lock and supported two active touch pointers. Ubuntu GNOME reported `disable-while-typing=true` on the development laptop. That setting can suppress motion from the paired touchpad before browser input dispatch. The README records the system preference and how to change it. [libinput palm detection](https://wayland.freedesktop.org/libinput/doc/latest/palm-detection.html#disable-while-typing)

The floor bundle follows the reverse view’s sweep around the partition and ends in capped service boxes. Receiver leads feed the box below the desk. The east run emerges at the outside face of the slab below the parapet, while the hero view’s suspended arcs terminate at pier brackets. The sag curves and low-profile floor routes are static geometry in the existing batches.
