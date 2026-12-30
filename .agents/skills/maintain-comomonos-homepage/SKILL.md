---
name: maintain-comomonos-homepage
description: Change the Comomonos treehouse homepage, pixel art, parallax, cabin and Room 2 layout, gallery interactions or animated footer chase.
---

# Maintain the treehouse

Open the [local homepage](http://127.0.0.1:8000/) before changing it. The page descends through a single place. The dusk treehouse introduces the studio, the wooden cabin holds releases and the hatch leads down to the game’s Room 2 laboratory. Keep the hatch and ladder aligned as the galleries grow. Let the devices stand out against quieter walls.

## Draw at the final pixel grid

The original visual references included @pixelgustavo, @pixel.hoo, @rachels_ham and @arts.of.win on Instagram. For new work, start with the actual treehouse in this checkout. Its lighting, scale and level of detail should carry through both floors.

- Use the existing [hero layers](../../../assets/heroes/) and [room tiles](../../../assets/rooms/) as the art reference. Aim for readable silhouettes, warm window light, deep violet shadows and restrained dithering. Draw clusters deliberately at native resolution. Recompose for a new grid instead of shrinking a detailed picture or baking in enlarged pixels.
- [site.css](../../../assets/site.css) supplies Jersey 10, nearest-neighbor fallbacks and separate scales for the hero, tiles and machines. The wordmark is 66 × 11. Keep edges crisp and check actual crops at each breakpoint.
- [index.html](../../../index.html) stacks a 480 × 160 sky and three 496 × 176 planes, valley to forest. Each plane has eight extra pixels per edge. [parallax.js](../../../assets/parallax.js) spends that margin on scroll and pointer travel, rounded to whole CSS pixels. Keep text still. Check the mobile crop, wide edges and static scene with motion disabled. The social image is the separate dusk.png composite.

## Keep the hardware playable

Use the [device skill](../add-comomonos-device/SKILL.md) for sprite geometry. The device itself is the link. Keep the title screen visible without a Play overlay, caption or extra panel. Use a short, distinct stepped motion per device on hover and keyboard focus. Move case and cover together while keeping the hit area still. Preserve the tap versus scroll handling in [consoles.js](../../../assets/consoles.js) and the flask that cycles only basement shell colors.

## Animate the floor above the credit

[chase.js](../../../assets/chase.js) coordinates the courier, crab, gopher and parcel. Use pauses, reactions and role reversals. A cue records seconds relative to the stop, a frame and an optional sign. Negative frames reverse facing. One em in the chase is one source pixel. Match the JS frame widths with CSS and the strips. Keep the gopher attribution in the markup.

Watch several changes of direction at phone and desktop widths. The courier and crab should turn in view without blinking out or teleporting. Resize mid-scene and check that motion stops offscreen, in a hidden tab and for reduced motion. Keep the still poses legible without JavaScript.

Follow the [preview checks](../verify-comomonos-site/SKILL.md). Check the generated homepage as well as the raw preview when changing markup or discovery.

## Open Room 2 from the desk

The old PC in the basement opens Room 2 as a 3D page. Read its [notes](references/room2.md) before changing the desk or the room.

## Keep discovery automatic

[home.html](../../../home.html) includes the raw [index.html](../../../index.html). Preserve the two gallery markers. Jekyll reads `games/<slug>/metadata.json` through [data_dir](../../../_config.yml) and [the card template](../../../_includes/cards.html) emits ordered links and cover images. The [preview module](../../../_tools/preview.js) reads directory listings when Python serves the raw page. Keep both renderers in sync. [consoles.js](../../../assets/consoles.js) turns the cartridge links into play routes without downloading ROMs or guides up front.

The figure on the stairs of the hero is the courier. Its balloon “Come explore!” opens the [treehouse world](../maintain-comomonos-treehouse/SKILL.md) and moves with the picture. Its edge and tip are drawn in [site.css](../../../assets/site.css) with the pixel size of the hero. Keep it clear of the wordmark and inside the page at every width. Keep the adventure card pointing to [/games/comomonos/](../../../games/comomonos/). Preserve the “Made with ♥ big chunky pixels” credit after the chase. Keep [Vibes](../../../CONTRIBUTING.md#standalone-vibes-projects) unlisted.
