---
name: add-comomonos-game
description: Add or update a Comomonos release or experiment, including its game folder, metadata, gallery order, cover art and destinations.
---

# Add a game folder

Check for an existing slug in [games/](../../../games/). Use [the metadata reference](../../../CONTRIBUTING.md#metadata-reference) and confirm title, platform, warnings and links from supplied material or the official release. Use one folder per cartridge. Ashgate has separate GB and GBC editions with different saves and URLs.

1. Choose `games/<slug>/`. The folder name is the public identifier. Use `section: games` for the cabin or `section: experiments` for the basement. Use `order` to position the card within that section.
2. Write `metadata.json` and add a native-resolution `cover.png`. Use the original title frame or approved art. Avoid enlarged captures. The centered crop must keep the title visible. A linked game can supply `itch` or `url` without a cartridge.
3. For cartridges, [host the ROM](../host-comomonos-game/SKILL.md) and [write instructions](../write-comomonos-guide/SKILL.md). The metadata sets gallery plastic, close-up shell, optional motion, theme and default device. The extension sets the emulated platform.
4. Use the existing `classic`, `color`, `advance` or `pc` sprite. For new hardware, follow [add-comomonos-device](../add-comomonos-device/SKILL.md).

Discovery is automatic. A normal release needs no JS edits, hand-authored homepage card or per-game launcher. If changing the metadata contract, check [the card template](../../../_includes/cards.html), [local preview](../../../_tools/preview.js), [loader](../../../assets/consoles.js), validator and public reference together.

Run [the repository checks](../../../AGENTS.md#preview-and-verify). Verify the direct link and gallery link, the actual cover crop, neighboring cards and any wide Advance sprites. Check the Pages output with scripts disabled.
