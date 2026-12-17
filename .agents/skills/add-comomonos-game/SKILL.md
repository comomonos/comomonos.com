---
name: add-comomonos-game
description: Add or update a release or experiment on the Comomonos homepage, including itch.io links, local routes, cover art and platform selection.
---

# Add a game card

## Choose the destination

Confirm the title, platform, playable URL or export, and artwork from the supplied material or the game's official page. Use its actual slug. Check for an existing card before inserting another.

- For a release, edit `#games .games` in `index.html`. Link directly to the title’s itch.io page and use an accessible name like `Play Grimfish on itch.io`. Review the homepage description and Open Graph copy if their game lists change.
- For an experiment, edit `#experiments .games` in the same file. Keep `vibes/index.html` as a redirect. Existing local links use `/vibes/<slug>/`. Follow [host-comomonos-game](../host-comomonos-game/SKILL.md) when installing a build. Include any relevant content warning in the accessible name, as Gutshift does.

## Fit the artwork to the device

Put the title screen or approved cover in `assets/games/`. Use a native-resolution PNG with one image pixel per art pixel. If a cover has been enlarged for itch.io, recover the original grid or use a native screenshot. The browser handles nearest-neighbor scaling. Both renderers center-crop the image to fill the screen. Check title edges and leave room for the mobile Play prompt near the bottom.

| Platform | Machine class and SVG ID | Screen shape | Example |
| --- | --- | --- | --- |
| Original Game Boy | `classic` | 160 × 144 | Gritmoon |
| Game Boy Color | `color` | 160 × 144 | Grimfish |
| Game Boy Advance | `advance` | 240 × 160 | Gutshift |
| DOS or desktop PC | `pc` | 4∶3 | Comomonos |

For a different platform, see [add-comomonos-device](../add-comomonos-device/SKILL.md). Room 2 supports experiments beyond handhelds.

## Insert the card

Copy a direct child of `.games` and change the name, destination, machine, SVG fragment and image together. This existing homepage card shows the complete structure.

```html
<a class="game" aria-label="Play Grimfish on itch.io" href="https://comomonos.itch.io/grimfish">
  <div class="machine color lagoon">
    <svg aria-hidden="true"><use href="/assets/machines.svg#color"/></svg>
    <div class="cover">
      <img src="/assets/games/grimfish.png" alt="">
    </div>
  </div>
</a>
```

- The anchor names the game and is the entire hit target. Keep the image decorative. The renderer replaces the machine contents with a canvas after decoding the image. Play, tilt and focus behavior are shared.
- Release Color shells use `lagoon` or `violet`. The basement assigns colors by position and rotates them with the flask. Keep `sand` on Gritmoon. The `dmg` class tints monochrome artwork green. The `ashgate` treatment reads a nested title span and is specific to those covers.
- At desktop widths the basement reserves a wider first column for the Advance. Check placement before inserting or reordering wide models. Adjust the grid if needed while retaining the shared `--dot` scale in `assets/site.css`.

Run the checks in [AGENTS.md](../../../AGENTS.md). With scripts enabled, confirm every `.game` gets one canvas. With scripts disabled, confirm that the matching device, cover and link still work.
