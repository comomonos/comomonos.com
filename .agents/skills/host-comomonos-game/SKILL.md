---
name: host-comomonos-game
description: Install or replace a game ROM or standalone web export on comomonos.com while preserving public links, downloads and browser saves.
---

# Host a game build

## Game Boy family

Package one distributable ROM according to [CONTRIBUTING.md](../../../CONTRIBUTING.md). Use the actual build, compare the bytes with the supplied cartridge and preserve any relevant license notices. Use the shared mGBA runtime in [assets/player/mgba/](../../../assets/player/mgba/). A new game only needs its [game folder](../add-comomonos-game/SKILL.md) and [guide](../write-comomonos-guide/SKILL.md).

Use lowercase `.gb`, `.gbc` or `.gba`. Keep the folder slug and extension stable across updates. Confirm that saves made before the change still open and that two different games cannot share battery data. Test the direct URL on reload, gameplay input, restart, the ROM download and any guide downloads.

Keep [existing experiment redirects](../../../vibes/) pointing to `/#play/<slug>`. Their backup download links need the current ROM filename. For exports with embedded ROMs, check for the original binary before extracting anything. Inspect large files with bounded output. Preserve extra downloads when replacing a game, including Gravebell's source archive and single-file offline player. Test the latter from disk without a network.

## Other platforms

For a standalone export, put the web build under its game folder, for example `games/<slug>/web/index.html`, and set the card's `url` to `/games/<slug>/web/`. Preserve established routes such as `/point-and-click-adventure/`. Keep its hero and external card links distinct.

Keep each build's loader, data, workers, WASM and licenses together. If the launcher is missing, inspect the matching runtime before adapting one. Check root-relative asset requests, content types, direct reload, console errors and touch play. Jekyll processes JSON and YAML under `games/` as data. Verify the [actual Pages build](../../../AGENTS.md#verify-the-published-site) especially for nested exports and filenames starting with underscores.
