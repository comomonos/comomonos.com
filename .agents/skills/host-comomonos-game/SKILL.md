---
name: host-comomonos-game
description: Install or update a playable static web export in comomonos.com, including Vibes game folders, missing index.html launchers, ROMs and WebAssembly dependencies.
---

# Host a game build

Use this for self-hosted games. For an external itch.io destination, only the [gallery card](../add-comomonos-game/SKILL.md) is needed.

## Inspect the export

Identify its entry page, runtime, content files, license notices and any applicable content warning. Check existing paths before replacing files. Work from the supplied or official export. Keep the game’s source project and intermediate build products outside the website.

For a new experiment, put the playable contents directly in `vibes/<slug>/`, with `index.html` at that level. Link to `/vibes/<slug>/` so relative requests resolve inside the game directory. Preserve the route for an existing build.

## Match the runtime

- **Single HTML export** — Gravebell and Gutshift have assets embedded in large HTML files. Keep the export intact, naming the entry file `index.html`. Inspect the head or search with bounded output to avoid dumping embedded data.
- **Game Boy or Color ROM** — `vibes/ashgate-gb/` and `vibes/ashgate-gbc/` show a working binjgb launcher. For a compatible ROM missing a page, reuse the matching launcher, controller markup, stylesheets, scripts, WASM and both license files. Replace the sample ROM, title, description and key guide. Set `ROM_FILENAME` before the scripts to the exact case-sensitive filename. Choose a unique filename because `simple.js` uses it for local saves.
- **WebAssembly export** — Keep the loader and matching binaries together with any data files or workers. `point-and-click-adventure/` loads `game.js` and `game.wasm` with a custom canvas and progress indicator. Its byte count belongs to that specific build. Use the export’s own loader contract for other engines.

If an entry page is missing, inspect the matching runtime or upstream build instructions before adapting a launcher. A ROM for another platform requires a compatible runtime. Flag any missing artifact that prevents actual play.

## Test the direct URL

Open the folder URL over HTTP and reload it directly. Check that the title screen appears, input works and the game starts. Inspect the network panel for missing assets, case errors, HTML returned in place of a binary and requests escaping the game folder. Test supported touch controls in portrait and landscape.

GitHub Pages filters some filenames during publication. If the export needs a directory such as `_framework`, include its exact path in `_config.yml` and verify the resulting artifact. Preserve the agent file exclusions.

Finish the [gallery card](../add-comomonos-game/SKILL.md) and follow it to the same working URL.
