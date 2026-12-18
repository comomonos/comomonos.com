# Comomonos

[Small games for old machines](https://comomonos.com/). Explore a pixel-art treehouse, pick a device and play in the browser. This repository contains the website source, artwork, players and playable builds. You can run all of them from a single clone.

## Start locally

```sh
git clone https://github.com/comomonos/comomonos.com.git
cd comomonos.com
python3 _tools/check_games.py
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the treehouse](http://127.0.0.1:8000/). Python 3 and a browser with JavaScript are enough for the source preview. Serve the repository root over HTTP so absolute paths, directory discovery and WebAssembly work. Keep this server local because it exposes the entire checkout.

With Python 3.9+ and a recent Node.js, run `sh _tools/check.sh` for the offline checks used by CI. They test release imports, validate every game folder, boot the enrolled cartridges in mGBA and check the adventure JS and WebAssembly. No package install, GitHub credentials or sibling checkouts are needed.

GitHub Pages runs Jekyll on `main`. It generates the galleries and Vibes directory, including links that work with scripts disabled. Use the [Docker preview](AGENTS.md#verify-the-published-site) to check that output. The Python server alone shows a plain directory at `/vibes/`.

## Where to work

| Try locally | Source and decisions |
| --- | --- |
| [Homepage](http://127.0.0.1:8000/) | [index.html](index.html), [site.css](assets/site.css) and the [treehouse art and motion guide](.agents/skills/maintain-comomonos-homepage/SKILL.md). The cabin and basement belong to the same scene. |
| [Our games](http://127.0.0.1:8000/#games) and [Our experiments](http://127.0.0.1:8000/#experiments) | Each [game folder](games/) supplies its own metadata and assets. [Add a game](CONTRIBUTING.md#package-a-cartridge) without editing a catalog. [How discovery works](AGENTS.md#how-discovery-works) explains the two renderers. |
| [Gritmoon](http://127.0.0.1:8000/#play/gritmoon) | All handheld games use the [shared player](assets/player/). Try switching the same cartridge between Color and Classic. [Player guide](.agents/skills/maintain-comomonos-player/SKILL.md) covers controls, screens and save compatibility. |
| [Meet the troop!](http://127.0.0.1:8000/games/comomonos/) | The [point-and-click adventure](games/comomonos/) has its own SDL runtime. See the [CRT guide](.agents/skills/maintain-comomonos-crt/SKILL.md) for the monitor, picture menu and pointer coordinates. |
| [Vibes](http://127.0.0.1:8000/vibes/) | [Independent prototypes](CONTRIBUTING.md#standalone-vibes-projects) live outside the treehouse. The same game can have a separate standalone export here. |

## Continue in a fresh session

Open the repository root in Codex and describe the next change. [AGENTS.md](AGENTS.md) gives the project direction and points to the relevant [repository skills](.agents/skills/). They are also readable as ordinary Markdown. For example, “Check the treehouse on a narrow phone and show me how the parallax handles the crop.”

Use `git status --short --branch` and `git log -5 --oneline` for recent work. For a particular area, try `git log -5 --oneline -- games/comomonos/`. A clone includes committed files and history. Browser saves, running previews, credentials and chat history stay outside Git.

For version questions, consult the [release records](.github/game-releases.json) and [release workflow](.github/workflows/sync-releases.yml). The [publishing guide](CONTRIBUTING.md#automatic-game-releases) lists the upstream projects, the files they supply and recovery steps. The website owns the artwork, launcher and instructions across updates.
