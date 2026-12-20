---
name: add-comomonos-device
description: Draw a new pixel art device or update a gallery sprite, keeping the screen opening, cover and shared pixel scale aligned.
---

# Add a device sprite

Check [the metadata reference](../../../CONTRIBUTING.md#metadata-reference) first. Use an existing sprite when the hardware is supported. Game Boy cartridges use the [shared player](../maintain-comomonos-player/SKILL.md) for close-ups.

Select the sprite with the game's `device` in `metadata.json`. Both [Pages](../../../_includes/cards.html) and the [local preview](../../../_tools/preview.js) use that ID. Register new device names and supported extensions in [the checker](../verify-comomonos-site/scripts/check_games.py). A new sprite alone does not provide emulation for a different console.

## Use one pixel grid

In `assets/machines.svg`, give each symbol the same ID as its machine class. Draw the silhouette, shadows, highlights and controls on integer coordinates using horizontal and vertical steps. One view box unit is one sprite pixel. Reuse shared details from the definitions at their native size. Use `currentColor` for recolorable plastic and a dark rim around the screen.

| Hardware | Sprite size | Screen x, y, width, height |
| --- | --- | --- |
| Classic | 120 × 176 | 20, 24, 80, 72 |
| Color | 120 × 176 | 20, 20, 80, 72 |
| Advance | 208 × 176 | 44, 47, 120, 80 |
| PC | 152 × 176 | 20, 24, 112, 84 |

In `assets/site.css`, multiply the width and height by the shared `--dot`. Set the three grid columns and rows to the margins and screen dimensions. For the Advance those are `44fr 120fr 44fr` and `47fr 80fr 49fr`. Keep the cover in the middle cell. Check the widest row when changing grid proportions or breakpoints.

Draw only the hardware. Use matte colors, short stepped corners and a broad plum shadow along the bottom edge. Leave off reflections, stickers, charms, scenery and text.

Use the same SVG and cover markup with or without JavaScript. Check the shadow, short shake on hover or keyboard focus, reduced motion, alignment and tap target. Verify that the flask only changes basement colors and that no cards overlap on a phone, tablet or desktop. The close-up player has a separate bezel and LCD effect in `assets/player/`.
