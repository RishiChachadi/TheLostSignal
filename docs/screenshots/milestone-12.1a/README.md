# M12.1A observatory refinement

## Baseline and direction

The [baseline plates](before/) were captured on commit `d84c67445127112681ac6b2e215b056f7f652681` using the same review driver, viewport, quality and camera poses as the refinement plates. The [approved Gemini observatory](../../../concept-art/singularity/01-observatory.png) shows ivory structure with darker slots between the ribs, a luminous disk higher in the glazing, and floor charts with consistent visual weight.

In the [grazing baseline](before/18-inlay-grazing.png), the concentric rings break even where they cross no other geometry. The 11–47 mm raised rings and 19 mm tick marks readily project below one pixel with the existing non-MSAA canvas. Some separate trim pieces also overlap at the same height, especially where tick marks meet linear strips. The stone grout correction from M12.1 had already removed overlap between adjacent tiles. Move the astronomical artwork and baked contact lighting into a common mipmapped, anisotropically filtered floor surface.

The refinement keeps the approved wall, gallery and traversal envelopes. Layer stone within those bounds, darken concealed joins, detail both faces of the calibration screen, and shift the apparent celestial framing using scene coordinates and the existing lens shader. Use the M12.1 benchmark route and the existing gallery and instrument placements for the comparison.
