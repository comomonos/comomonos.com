---
name: maintain-comomonos-crt
description: Modify or debug the Comomonos point-and-click adventure launcher, VGA monitor, CRT shader, on-screen display, SDL frame capture and mouse or touch alignment.
---

# Maintain the adventure monitor

Work in [games/comomonos/](../../../games/comomonos/). Check both the hero and PC card at the [local preview](http://127.0.0.1:8000/). They launch the same standalone game at [/games/comomonos/](http://127.0.0.1:8000/games/comomonos/). The toolbar returns to Games and gets the itch.io destination from metadata.

## Find the right layer

- [index.html](../../../games/comomonos/index.html) and [monitor.css](../../../games/comomonos/monitor.css) build the cabinet, tube, glass, bezel buttons and stand. Use real 386-era VGA monitor references when changing the proportions or materials.
- [adventure.css](../../../games/comomonos/adventure.css) and [adventure.js](../../../games/comomonos/adventure.js) handle layout, toolbar, settings, standby and fullscreen. The on-screen display (OSD) is native HTML behind the glass. Its scanlines are CSS. It deliberately stays flat and readable at every setting, including filter off. The bezel and toolbar operate the same menu.
- [runtime.html](../../../games/comomonos/runtime.html) loads the SDL export inside a same-origin iframe. The website owns this loader. The [importer](../publish-comomonos-game/scripts/sync_releases.py) replaces the generated game.js and game.wasm together and patches the uncompressed byte count. Preserve the BYTES declaration and runtime hooks. For release work use the [publishing skill](../publish-comomonos-game/SKILL.md).

## Keep the picture and input aligned

SDL draws a 320 × 200 game at integer scale, sometimes with letterboxing. Keep the 8:5 image. The layout code calculates the visible source rectangle, iframe transform and pointer area together. The original WebGL buffer can clear after presentation. Capture it in postMainLoop in the same frame and pause in preMainLoop so an asynchronous wake-up cannot undo standby.

[crt.js](../../../games/comomonos/crt.js) bends the picture and scanlines. The shader and mapPointer use the same transform from glass to game coordinates. Change them together, including the rounded corner boundary. The output canvas lets input through to SDL. Remap the original events before SDL sees them to preserve pointer capture and gestures. Skip correction when the raw picture is showing.

## Verify in a browser

- Check the [display defaults](../maintain-comomonos-player/references/display.md) on desktop and mobile with no saved overrides. Enable Show device and CRT filter in Display before checking the bezel and curved glass.
- Compare curvature at zero and maximum. Click and tap targets near each edge and the center. Check that the black corners reject presses. Repeat after resize, fullscreen and fractional browser zoom.
- Try Monitor, TV, Arcade, reset and filter off. Drag a slider, use the bezel keys and keyboard, close with Escape and reload. Check the O shortcut after clicking inside the SDL frame and the reasons shown when picture settings are disabled. Keep controller navigation in the Game Boy player. Settings persist under player/comomonos/crt when storage is available.
- Test standby and wake with sound, a narrow portrait screen and landscape. Losing the filter WebGL context should reveal the playable iframe. Restoring it should recover the picture. The offline checks validate the export structure only.
