---
name: maintain-comomonos-player
description: Modify or debug the shared Comomonos mGBA browser player, including the LCD, close-up hardware, controls, sound, save migration and navigation.
---

# Maintain the shared player

Use [assets/consoles.js](../../../assets/consoles.js) for gallery metadata and [assets/player/](../../../assets/player/) for runtime behavior. Keep per-game content in [game folders](../../../games/). Preserve the distinction between the ROM type and the selected shell.

## Preserve the player experience

The pixel-art gallery zooms into a realistic handheld. Use physical hardware references for proportions, materials, recessed controls, button travel and moving shadows. Keep the screen large on phones and cap the housing size on desktop. Fit the layout automatically and offer rotation only when both orientations fit.

Keep the LCD effect and on-device controls visible. The compact toolbar leaves room for gameplay. Restart belongs under Pause with confirmation. [index.html](../../../index.html) owns the shared controls table. The separate How to play panel uses the game's guide and menu theme. Fullscreen and adjustable picture settings belong to the [adventure CRT](../maintain-comomonos-crt/SKILL.md).

Use Gritmoon to check the sand-colored default Color view and the green Classic switch, Grimfish for Color-only hardware and Gutshift for Advance. The two Ashgate editions have separate identities. Avoid slug-specific branches in the engine.

## Find the affected code

- `player.js` handles deep links, focus, guide loading, pause, restart, rotation and closing. The guide and ROM are separate lazy requests. Check return to the correct section for direct links as well as card launches.
- `emulator.js` loads mGBA and handles frames, sound and battery storage. The stable identity is `<slug>.<extension>/sram`. Preserve the legacy JSON `/extram` and standalone Advance import paths. Use isolated test saves. Check reload and restart.
- `screen.js` has WebGL and software paths. Verify 160 × 144 for GB and GBC and 240 × 160 for GBA. Switching a `.gb` device updates the shell and palette in place, even when paused. Dual-mode ROMs such as Gritmoon v0.3 use the header's Color flag, regardless of extension. Color shows native pixels, Classic maps brightness to four green shades. Test the previous version's save and preserve the original `.gb` key.
- `input.js` merges keyboard, controller and individual touch sources. Test simultaneous movement and action, short taps, releasing on blur and Xbox View/Menu in standard and raw mappings. Advance adds shoulder buttons.
- `handheld.css` covers DMG and Color. The horizontal DMG has Select and Start under the D-pad and Color has them under A and B. `advance.css` covers wide and folding layouts. Check physical button travel, labels, thumb targets and toolbar overlap.

Follow the [preview checks](../../../AGENTS.md#preview-and-verify). Test a narrow phone, landscape and a desktop where rotation is offered. Verify original ROM bytes on download, audio mute, tab backgrounding, back navigation and reopening. Keep runtime credits and license notices current.
