---
name: verify-comomonos-site
description: Check the static website, documentation links, clean checkout, Python preview, player and CRT interactions, and generated GitHub Pages output.
---

# Verify comomonos.com

Run from the root. The playable checkout only needs Python 3 for local serving. The offline checks use Python and Node built-ins. See [development tools](../../../CONTRIBUTING.md#development-tools) to match CI with optional mise or use your own runtimes. Choose checks for the change.

| Command | Coverage |
| --- | --- |
| `python3 _tools/check_games.py` | Game folders, metadata, guide assets and adventure loading size |
| `sh _tools/check.sh` | Above plus [documentation links](scripts/check_docs.py), importer and [preview path tests](scripts/test_preview.py), cartridge boot, display defaults, save restoration and adventure export structure |
| `node .agents/skills/verify-comomonos-site/scripts/check_browser.mjs` | Real browser interaction on the working tree. An optional directory argument tests an existing Pages output instead. |
| `python3 .agents/skills/verify-comomonos-site/scripts/check_checkout.py --browser` | Offline checks on a temporary copy, then a browser check with developer tooling removed. Add `--committed` for exactly HEAD or omit `--browser` for offline checks alone. |

The [checkout check](scripts/check_checkout.py) includes tracked and non-ignored pending files by default. Use Python 3.12+ for archive extraction and a recent Node with ES module detection. The [browser driver](scripts/browser.mjs) starts a separate loopback Python server on a free port, uses Chrome or Chromium with a disposable profile and isolates physical controllers. Set `CHROME` to an executable if auto-detection fails. Use a trusted checkout. Never put real browser data into tests.

The [gallery test](scripts/check_browser.mjs) calls the [player tests](../maintain-comomonos-player/scripts/check_browser.mjs), [monitor tests](../maintain-comomonos-crt/scripts/check_browser.mjs) and [Room 2 tests](../maintain-comomonos-homepage/scripts/check_room2.mjs). Keep assertions beside the subsystem. The [offline runner](scripts/check.sh) and [folder validator](scripts/check_games.py) own the commands exposed by the two small compatibility launchers in `_tools/`. Keep [preview.js](../../../_tools/preview.js) usable without the skills.

## Review visible changes

Check [Our games](http://127.0.0.1:8000/#games), [Our experiments](http://127.0.0.1:8000/#experiments) and the affected direct URL on phone, tablet and desktop. Inspect a new row's first card, overflow, hover, keyboard focus, Enter, tap, drag cancellation, scrolling and reduced motion. Check the browser console and network. Play, pause, reopen, compare the ROM download to the source and verify the guide and saves. Keep captures and test packages outside the checkout.

Use the [Pages procedure](references/pages.md) when changing discovery, publishing, paths, templates or CI. Include the [PR subdirectory check](references/pages.md#pull-request-previews) for new URL patterns and preview workflow changes. The Python preview uses JavaScript and directory listings. It cannot verify the static links or styled Vibes directory.
