# The Last Station · 雨澄駅

[Approved view](../concept-art/anomaly/03-last-station.png) · [Player view](screenshots/milestone-11.3/hero-high.png) · [Transition recording](screenshots/milestone-11.3/round-trip.webm)

Amasumi is a fictional neighbourhood stop. White fluorescent pairs and a pale green station strip frame the approach. The opposite shelter, domestic windows, clocks and a vending cabinet give a familiar scale to the rails. Follow the ochre line past the last roof bay. The first exposed bracket lights mark the change of gravity. Look back after the final transverse strip. The upper board repeats a departure. The shutter stays closed.

## Dimensions and route

Coordinates below are metres in the [movement chart](DIRECTIONAL_GRAVITY.md). Z stops being world Z on the bend. The visitor can remain at X = 0 all the way from the street to the shutter and back.

| Chart extent | Construction |
| --- | --- |
| −97 | T shortcut on the shopping street |
| −101 to −112 | 5.6 m level hall and four gate cabinets. The central gap is 1.22 m. |
| −112 to −154 | 42 m ordinary foreground. East deck X −2.15 to 4.85, west deck −14.5 to −9.5. Track axes −4.06 and −7.68. |
| −114.8 to −150.8 | Two 36 m folded shelters. Seven frames each, spaced 5.6 m apart. |
| −154 to −183.845 | A 19 m radius bend, about 29.85 m long. Walking straight through takes about 11.5 seconds at 2.6 m/s. |
| −183.845 to −212 | Vertical landing on world Z −173. Feet climb from world Y 19 to about 47. The optional board is east at chart Z −201. |

From the entrance, uninterrupted forward travel takes about 43 seconds. A round trip plus looking at the platform, city and board allows roughly two minutes. There are no timers or required stops. Only the east platform is accessible. The station is level with the street. There is no stair flight or overhead footbridge as pictured in the concept. This keeps the bend visible and the return route legible. The west side is a fenced architectural counterpart. The entrance gate, the clock, the station name and the departure boards use the same placement data for appearance and clearance.

## Structural audit

- The hall slab overlaps the street and deck collision rectangles. Its walls close the ends of the commercial pavements and short returns close the deck shoulders. The gate cabinets, vending plinth, seating, columns, mast feet, notice board and far wall have independent blockers. The hanging panels clamp jump height under their actual lower edges.
- Deck slabs sit on transverse beams and paired piers tied into a continuous concrete bed. The whole elevated assembly follows the rail arc. The impossible cantilever above the last houses is intentional. Each platform has inner and outer guard runs, cross closures and full-height collision on the accessible sides. Narrow raised ribs and seams are visual detail on the continuous support plane.
- The same sweep maps sleepers, rails, paving, beams, posts, wet highlights and power lines. Quarter-metre sections on the bend keep chord error under half a millimetre at the walking surface. The short transverse tactile strips are separate trim. Double-leg trusses span the line every 8 m. Pendant rods meet both sagging conductors. Braces tie into mast crosspieces. The corrugated shelter has a central spine and paired inclined beams.
- [Station tests](../tests/station.test.ts) probe the complete lane, side guards, sign clearances, supporting geometry, named fixtures and closed end. They compare every wet mesh vertex to the physical map. [Browser traversal](../scripts/anomaly/station-route.mjs) holds movement through the gates, jumps on the approach, bend and landing, tests the end stop, inspects the board, and returns past the hall. Tests cover selected clearances and do not certify every ornamental joint.

## Weather and sound

The existing horizontal mirror is confined to the street and switched off beyond the hall. Wet station metal and concrete use pre-bend positions and the current view ray projected into the local frame. Two canopy rows and the open bracket lights provide analytic highlights modulated by a mottled water mask. Rail caps have a separate grazing response. These approximate lamp streaks cannot reflect passing objects or reproduce exact roof occlusion. No additional reflection target is needed.

Rain follows local gravity in the open rail corridor. Streaks move along the same normal as a jumping visitor and curve with the platform. Both shelter footprints are masked. Buildings stay upright. Reduced motion removes streaks and applies a peripheral mask while turning. Hidden documents suspend the preview.

M starts one local audio context. Filtered metal rain fades under the roof, the traction hum grows on the curve, and short impacts change across paving. Distant resonances and an original four-tone call are scheduled on the audio clock. The board is readable with sound disabled. Blur, pointer unlock, visibility loss, Escape and unmount close the context.
