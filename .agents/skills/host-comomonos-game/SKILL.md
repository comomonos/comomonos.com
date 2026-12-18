---
name: host-comomonos-game
description: Install or replace a game ROM, homepage web export or standalone Vibes project on comomonos.com while preserving public links, downloads and browser saves.
---

# Host a game build

Check [automatic releases](../../../CONTRIBUTING.md#automatic-game-releases) first. Use the [publishing skill](../publish-comomonos-game/SKILL.md) for an enrolled game. The website imports only release binaries and records the upstream digest. A manual binary replacement without the matching release record can leave the site out of sync.

## Game Boy family

Package one distributable ROM according to [CONTRIBUTING.md](../../../CONTRIBUTING.md). Use the actual build, compare the bytes with the supplied cartridge and preserve any relevant license notices. Use the shared mGBA runtime in [assets/player/mgba/](../../../assets/player/mgba/). A new game only needs its [game folder](../add-comomonos-game/SKILL.md) and [guide](../write-comomonos-guide/SKILL.md).

Use lowercase `.gb`, `.gbc` or `.gba`. Keep the folder slug and extension stable across updates. Confirm that saves made before the change still open and that two different games cannot share battery data. Test the direct URL on reload, gameplay input, restart, the ROM download and any guide downloads.

For exports with embedded ROMs, check for the original binary before extracting anything. Inspect large files with bounded output. Preserve extra downloads when replacing a game, including Gravebell's source archive and single-file offline player. Test the latter from disk without a network.

## Standalone Vibes projects

Drop the complete build into `vibes/<folder>/` with a plain `index.html` and relative asset paths. See [Standalone Vibes projects](../../../CONTRIBUTING.md#standalone-vibes-projects). GitHub Pages lists direct project folders at `/vibes/`. Keep the directory unlinked from the homepage. Test the generated link and load the project directly.

Preserve the original Ashgate GB, Ashgate GBC, Gravebell and Gutshift pages independently of their shared-player editions in `games/`. Include each export's runtime, assets and licenses.

## Other platforms

For a standalone export featured on the homepage, put the web build under its game folder, for example `games/<slug>/web/index.html`, and set the card's `url` to `/games/<slug>/web/`.

The [Comomonos adventure](../../../games/comomonos/) opens at `/games/comomonos/` from both the hero and the gallery card. Keep the itch.io link in the player header. When updating the game, replace `game.js` and `game.wasm` together and update the byte count in `runtime.html`. Preserve the player in `index.html`. Follow the [adventure CRT checks](../maintain-comomonos-crt/SKILL.md#verify-in-a-browser) to verify frame capture and input with the new runtime.

Keep each build's loader, data, workers, WASM and licenses together. If the launcher is missing, inspect the matching runtime before adapting one. Check root-relative asset requests, content types, direct reload, console errors and touch play. Jekyll processes JSON and YAML under `games/` as data. Verify the [actual Pages build](../../../AGENTS.md#verify-the-published-site) especially for nested exports and filenames starting with underscores.
