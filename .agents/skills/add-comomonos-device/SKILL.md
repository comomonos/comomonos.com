---
name: add-comomonos-device
description: Add a new hardware platform to the Comomonos game galleries or change a low-poly device, keeping the canvas, SVG fallback, cover and pixel scale aligned.
---

# Add a device model

Check [the existing platform list](../add-comomonos-game/SKILL.md) first. A new game on supported hardware only needs card markup.

## Use one coordinate system

Pick a unique machine class and use it as the SVG symbol ID and renderer type. Define the silhouette, horizontal center, view box and screen rectangle in model units. All current view boxes are 126 units tall. Start with the nearest existing model and keep the shared pixel scale.

| Example | View box | Screen x, y, width, height | Width and center in `sizes` |
| --- | --- | --- | --- |
| Classic or Color | `11 0 90 126` | `26 14 60 54` | `[90,56]` |
| Advance | `-1 0 150 126` | `29 31 90 60` | `[150,74]` |
| PC | `5 0 102 126` | `16 10 80 60` | `[102,56]` |

1. In `assets/machines.svg`, add a symbol with the chosen view box and screen opening. Use `currentColor` for recolorable shells.
2. In `assets/site.css`, size the machine using the same `--dot` multiplier as the others. The 126-unit height maps to 336 units of CSS scale. Set the three grid columns and rows to the margins and screen dimensions. For the Advance those are `30fr 90fr 30fr` and `31fr 60fr 35fr`.
3. Register the model width and horizontal center in `assets/consoles.js`. Add a branch to `build()` in `assets/hardware.js` before the shared Classic/Color fallback. Draw back to front and call `lcd(x,y,w,h,z)` at the actual depth of the recess.
4. Reuse the faceted controls and low-resolution materials. Textures belong on front-facing caps. Keep printed labels and decorative dots off the hardware. The projected screen carries the game artwork and Play prompt.

Check the model at rest, tilted both ways and focused head-on. Verify that the screen stays inside its bezel, the canvas clears the outer edges, and the fallback image fits the same opening. Test that the flask only changes the colors of the basement devices and inspect the desktop, tablet and phone grids. Keep screen scaling consistent across devices when making room for a wider model.
