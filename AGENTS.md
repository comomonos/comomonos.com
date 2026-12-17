# Working on comomonos.com

This repository contains the static website and playable web exports. Edit the HTML, CSS and JavaScript directly. There is no package install, bundler or generated game catalog.

## Adding a game

1. Start with [add-comomonos-game](.agents/skills/add-comomonos-game/SKILL.md) for the gallery, destination, cover and device markup.
2. For a game hosted here, also use [host-comomonos-game](.agents/skills/host-comomonos-game/SKILL.md) to install or update the playable export, including games missing an entry page.
3. If the platform needs a new model, use [add-comomonos-device](.agents/skills/add-comomonos-device/SKILL.md). Existing devices work through HTML classes alone.

Both galleries live in `index.html`. Use `#games` for itch.io releases on the cabin floor and `#experiments` for experiments on any platform in the basement (Room 2). Keep `vibes/index.html` as a redirect to `/#experiments` and preserve playable URLs under `/vibes/<slug>/`. The “Meet the troop!” link goes to `/point-and-click-adventure/` and its Comomonos card points to itch.io.

## Preview and verify

Run `python3 -m http.server 8000 --bind 127.0.0.1` from the repository root or reuse an existing server. Absolute asset paths, JavaScript modules and WebAssembly need an HTTP origin. Check [Our games](http://127.0.0.1:8000/#games), [Our experiments](http://127.0.0.1:8000/#experiments) and the [old Vibes redirect](http://127.0.0.1:8000/vibes/).

- Check the new card and its neighbors on a phone, tablet and desktop. Test the first card of a new row and check for overlap or horizontal scrolling.
- Confirm hover and keyboard focus reveal Play, Enter follows the link, one tap launches, a sideways drag tilts without launching, and vertical swipes scroll. Check reduced motion and the linked SVG fallback with JavaScript disabled.
- Verify the actual destination, console and network requests. Keep previews, screenshots and temporary exports out of the repository.

## Publishing

GitHub Pages publishes from `main`. A push triggers deployment. Only push when requested. Preserve `CNAME` and the exclusions in `_config.yml`. Adding `.nojekyll` would bypass those exclusions. A local Python server exposes the working tree, so check the Pages build output to verify publication boundaries.
