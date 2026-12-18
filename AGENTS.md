# Working on comomonos.com

The homepage, player and playable exports are static. GitHub Pages builds from `main` using Jekyll. There is no package install, JavaScript bundler or hand-maintained catalog. Only push when requested.

## Starting a fresh session

Check `git status --short --branch` and the history of the affected area, for example `git log -5 --oneline -- games/comomonos/`. Preserve existing edits. Read the relevant skill below, including when automatic skill discovery is unavailable. Everything needed for a [local preview](#preview-and-verify) is in this checkout.

The treehouse is the visual reference. Use native pixel art for the rooms and gallery, then realistic hardware for the close-up players. Keep the device itself clickable, the screens unobstructed and the UI usable by touch. “Meet the troop!” launches the adventure. The chase and “Made with ♥ big chunky pixels” credit finish the page.

Write [README.md](README.md) for people who want to play the games or run the site. Keep agent instructions here and detailed workflows in the relevant skills. Update [CONTRIBUTING.md](CONTRIBUTING.md) when publishing changes. Record the reason for a non-obvious change and any remaining verification in the commit or PR. Keep chat transcripts, credentials and machine-specific paths out of the repo.

## Choose a workflow

- [Maintain the homepage](.agents/skills/maintain-comomonos-homepage/SKILL.md) for treehouse art, parallax, rooms, gallery interaction and the chase.
- [Maintain the adventure CRT](.agents/skills/maintain-comomonos-crt/SKILL.md) for the standalone monitor, OSD, SDL frame capture and pointer alignment.
- [Add a game](.agents/skills/add-comomonos-game/SKILL.md) for a new folder, metadata, gallery order, cover or itch.io link.
- [Host a game](.agents/skills/host-comomonos-game/SKILL.md) for ROM updates, save compatibility and standalone web exports.
- [Write a guide](.agents/skills/write-comomonos-guide/SKILL.md) for illustrated instructions, menus or an LCD palette.
- [Add a device](.agents/skills/add-comomonos-device/SKILL.md) for gallery hardware sprites and pixel alignment.
- [Maintain the shared player](.agents/skills/maintain-comomonos-player/SKILL.md) for mGBA, controls, screen rendering and close-up devices.
- [Publish releases](.agents/skills/publish-comomonos-game/SKILL.md) for automatic imports, GitHub Actions, onboarding and rollback.

## Automatic game releases

[Sync game releases](.github/workflows/sync-releases.yml) checks Comomonos, Gritmoon, Grimfish and Grimgate DX on an hourly schedule. [The importer](_tools/sync_releases.py) updates existing binaries and [release digests](.github/game-releases.json). This list only controls automatic imports. Jekyll discovers games independently.

Keep the game folders, CRT launcher, art and instructions under website control. Leave experiments and standalone Vibes exports out of release automation. Never deploy from a game repository straight to website `main`. See [setup, checks and recovery](CONTRIBUTING.md#automatic-game-releases). Run `python3 -B -m unittest discover -s _tools` for importer changes. Keep credentials out of PR workflows.

## Game folders

Use [CONTRIBUTING.md](CONTRIBUTING.md) for the package format, metadata reference and publishing instructions. A new cartridge normally changes only `games/<slug>/`. Include the ROM, `metadata.json`, `cover.png`, `instructions.html` and all linked art and downloads. The slug sets `/#play/<slug>`. The original slug and ROM extension identify existing saves.

Keep releases in `#games` and experiments in `#experiments` (Room 2). The hero’s “Meet the troop!” link and the [gallery card](games/comomonos/metadata.json) both open [the adventure](games/comomonos/) at `/games/comomonos/`. The standalone adventure has its own SDL runtime, CRT display and itch.io link in the player header.

## Vibes

Keep `/vibes/` independent and unlinked from the main site. For rough prototypes, put the complete static export under `vibes/<folder>/` with its own `index.html`. [vibes.html](vibes.html) generates the directory on GitHub Pages. Leave `vibes/index.html` free for that output. The Python source preview shows a plain directory listing. Check the styled list in the Pages build.

The original Ashgate GB, Ashgate GBC, Gravebell and Gutshift pages in `vibes/` coexist with the shared-player editions in `games/`. Keep their files and URLs independent. See [the Vibes instructions](CONTRIBUTING.md#standalone-vibes-projects).

## How discovery works

- [\_config.yml](_config.yml) sets `data_dir: games`. Jekyll reads each metadata file as `site.data[slug].metadata` and publishes game files at their original paths.
- [home.html](home.html) renders the root route by including [index.html](index.html) and filling the two gallery markers with [the card template](_includes/cards.html). Keep the markers intact. The build excludes the raw index to avoid duplicate routes.
- [assets/consoles.js](assets/consoles.js) uses the embedded card data. The local Python server uses [the preview module](_tools/preview.js) to discover folders when the cards have not been rendered. Keep the two renderers in sync when changing card fields. Test Pages output without JavaScript.
- [assets/player/](assets/player/) contains the shared engine, hardware and UI. Game-specific instructions load on demand. Do not fetch every ROM or guide on the homepage.

## Preview and verify

Run `python3 _tools/check_games.py` from the root for a quick folder check or `sh _tools/check.sh` for all offline CI checks. Reuse an existing preview or run `python3 -m http.server 8000 --bind 127.0.0.1`. Open [Our games](http://127.0.0.1:8000/#games), [Our experiments](http://127.0.0.1:8000/#experiments) and the affected direct URL. The Python preview requires JavaScript and directory listings. It serves the working tree including repository-only files.

Check phone, tablet and desktop layouts, the first card of a new row and horizontal overflow. Check hover, focus, Enter, tap, drag cancellation, scrolling and reduced motion. Verify the destination, console and network. For cartridges, start playing, check controls, pause and reopen, compare the download with the source, and check instructions and saves. Keep screenshots and sample packages outside the repo.

## Verify the published site

The [PR check](.github/workflows/check-games.yml) validates game folders and builds with the GitHub Pages image. To reproduce it locally with Docker, use a temporary destination.

```sh
site="$(mktemp -d)"
docker run --rm --network none --user "$(id -u):$(id -g)" \
  -v "$PWD:/src:ro" -v "$site:/site" \
  -e PAGES_REPO_NWO=comomonos/comomonos.com -e JEKYLL_ENV=production \
  --entrypoint github-pages ghcr.io/actions/jekyll-build-pages:v1.0.13 \
  build --source /src --destination /site
python3 _tools/check_games.py --site "$site"
python3 -m http.server 8001 --bind 127.0.0.1 --directory "$site"
```

Preserve `CNAME`, the exclusions in `_config.yml` and the Pages build. Adding `.nojekyll` would skip gallery generation and repository-only exclusions. Keep automation examples under `.github/examples/`. Live website checks belong under `.github/workflows/`.
