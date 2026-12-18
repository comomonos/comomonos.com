---
name: write-comomonos-guide
description: Write or update illustrated How to play guides, per-game menu themes and four-shade Color palettes for Comomonos cartridges.
---

# Write a cartridge guide

Start with the game's instructions or official page. Verify objectives, game actions, content warnings and special combinations against the supplied ROM. Use original phrasing and approved illustrations or native game captures. Keep keyboard, touch and controller mappings in the shared Controls panel.

- Place `instructions.html` in the game folder. Write one static `article` with headings starting at `h4`. Avoid scripts, inline event handlers and page wrappers. Use relative paths for local images and downloads. Set image width, height and alt text. The player fetches the guide on the first How to play click.
- For illustrated scenes, follow [Gutshift](../../../games/gutshift/instructions.html). For units and terrain, see [Gritmoon](../../../games/gritmoon/instructions.html). Keep custom presentation in shared CSS when possible.
- Set `theme` in [metadata.json](../../../games/grimfish/metadata.json) so all menus and toolbar icons have sufficient contrast. For a monochrome ROM, `colorPalette` takes four theme keys in dark-to-light order. Dual-mode cartridges such as Gritmoon v0.3 supply native colors in Color mode. The Classic LCD remains green.

Run `python3 _tools/check_games.py`. Check first and repeated opens, mobile scrolling to the last paragraph, image loads, pause state on close, downloads, the Color switch where available and a second game for theme leakage.
