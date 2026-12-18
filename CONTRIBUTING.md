# Publish a game on comomonos.com

Add one folder under [games/](games/). GitHub Pages discovers it when the change reaches `main`. There is no catalog to register, custom launcher to build or homepage to edit.

## Standalone Vibes projects

For rough prototypes outside the homepage galleries, copy a complete web build to `vibes/<folder>/`. Include a plain `index.html` and use relative paths for the project's own CSS, JavaScript and other assets. No metadata, cover, ROM or shared player is required.

For example, `vibes/my-demo/index.html` becomes `https://comomonos.com/vibes/my-demo/`. GitHub Pages automatically lists each direct project folder with an entry page at `https://comomonos.com/vibes/`. Nested folders stay inside their project. The directory is unlisted on the homepage. Anyone with the URL can open it, so publish only trusted, public files.

Test the project URL directly in the [local preview](#check-the-folder). The raw server shows the filesystem listing. Check the [Pages output](AGENTS.md#verify-the-published-site) for the styled directory, navigation without JavaScript and any missing assets. Submit the folder in a website PR. The cartridge workflow below targets `games/`.

## Package a cartridge

Choose a stable folder name using lowercase letters, digits and hyphens. The example below opens at `https://comomonos.com/#play/my-game`.

```text
games/my-game/
├── metadata.json
├── my-game.gb
├── cover.png
├── instructions.html
└── first-room.png
```

A minimal `metadata.json` for the Game Boy uses four fields.

```json
{
  "title": "My Game",
  "section": "experiments",
  "device": "classic",
  "rom": "my-game.gb"
}
```

Use a native-resolution title image for `cover.png`. Write `instructions.html` as one static HTML fragment. Keep its images and extra downloads beside it or in subfolders. Relative links resolve from the instructions file.

```html
<article>
  <p>Find the lantern before the cave goes dark.</p>
  <h4>Light the way</h4>
  <img src="first-room.png" width="160" height="144" alt="The lantern beside the cave entrance.">
  <p>Press START to begin. Hold A to light the lantern.</p>
</article>
```

Use the shared Controls panel for input mappings. The guide should explain game actions, objectives and any content warning. Supply only public files you can distribute. Everything in the game folder can be published, including the ROM. Keep secrets, dependencies and intermediate builds outside it.

## Metadata reference

| Field | How to use it |
| --- | --- |
| `title` | Display name, including capitalization. |
| `section` | `games` for releases in the cabin or `experiments` for Room 2. |
| `order` | Optional integer 0–99999. Lower positions appear first. Defaults to 1000, with ties sorted by folder name. |
| `device` | Use `classic` or `color` for a 160 × 144 `.gb`, `color` for a 160 × 144 `.gbc`, or `advance` for a 240 × 160 `.gba`. A linked desktop game can use `pc`. |
| `rom` | Relative filename with a lowercase extension. The player runs this cartridge through mGBA and offers the original file for download. |
| `cover`, `instructions` | Optional relative filenames, defaulting to `cover.png` and `instructions.html`. Use paths inside this folder with the exact letter case. |
| `itch` | HTTPS game page. A cartridge keeps this link in its toolbar. |
| `url` | Destination for a linked game, such as a root-relative web export. Without a ROM, provide `url` or `itch` and a cover. With scripts disabled the first available link is `url`, `itch`, then the ROM. |
| `warning` | Text appended to the accessible card name. Include the warning visibly in the guide and game when appropriate. |
| `color`, `shell` | Optional six-digit hex colors for gallery plastic and the close-up case. The latter follows the card on Color and Advance by default. |
| `motion` | Optional hover and focus motion. Choose `hop`, `bob`, `shimmy`, `swing` or `dash`. Each device has a default. |
| `tint`, `coverTitle`, `badge` | Optional six-digit cover tint, title overlay and small title suffix. |
| `theme` | Optional menu colors. Use six-digit hex or eight-digit hex with alpha. Keys are `paper`, `ink`, `accent`, `trim`, `border`, `shade`, `toolbar`, `highlight`, `button` and `button-ink`. |
| `colorPalette` | For a `.gb` cartridge, four six-digit theme color names from darkest to lightest for Color mode. Classic keeps its green display. |

See [Gritmoon](games/gritmoon/metadata.json) for a monochrome cartridge that opens in Color, [Grimfish](games/grimfish/metadata.json) for a native Color game, [Gutshift](games/gutshift/metadata.json) for Advance and [Comomonos](games/comomonos/metadata.json) for a linked game.

Keep the slug and ROM extension stable during updates. The browser uses both for saves. The filename within the folder can change. Replace a ROM only with a compatible release or plan how players will carry their progress over.

## Check the folder

From the website checkout, run these commands.

```sh
python3 _tools/check_games.py
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the gallery](http://127.0.0.1:8000/#games) or [Room 2](http://127.0.0.1:8000/#experiments). Reload after adding the folder. Check the card and direct play link, actual gameplay, the guide and its images, the ROM download and returning to the right section. The local preview reads Python's directory listing. The [Pages build](AGENTS.md#verify-the-published-site) renders static links and images and tests them separately.

## Submit from a game repository with GitHub Actions

The [example workflow](.github/examples/publish-comomonos.yml) proposes one folder in a website PR. Merging the PR into `main` publishes it. The example is inactive in this repository.

### For any contributor

Build `dist/my-game/` in your own repository using the format above. You can upload the folder as a [workflow artifact](https://github.com/actions/upload-artifact), download it into `games/my-game/` in your fork of this website, and open a PR. This works without access to the website's credentials.

### For trusted projects with website write access

1. Copy the [workflow](.github/examples/publish-comomonos.yml) to `.github/workflows/publish-comomonos.yml` on your game repository's default branch. Set `SLUG` to your folder name. Supply the entire release in `dist/<slug>/` or insert your build step before the release check. The copy replaces the contents of that game folder in the proposed branch, so include all current artwork, guide files and extra downloads.
2. Arrange access with the website maintainers. The source repository's [GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token) is scoped to the source repository. Use a dedicated [GitHub App installation token](https://github.com/actions/create-github-app-token) limited to `comomonos/comomonos.com` with **Contents** and **Pull requests** set to read and write.
3. In the game repository, create a protected [environment](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) named `comomonos`. Set the environment variable `COMOMONOS_APP_CLIENT_ID` and environment secret `COMOMONOS_APP_PRIVATE_KEY`. Restrict it to trusted release branches and require review where available. App access covers the website repository, beyond a single game folder. Keep the key out of untrusted builds and pull requests.
4. Choose **Actions → Propose a Comomonos release → Run workflow** on the approved branch. The job checks the package, stages only `games/<slug>/`, and opens a PR with the source commit. An unchanged release exits without a PR.
5. Review the diff, the website's **Check game folders** result and the playable preview before merging. Check the direct URL after deployment. To roll back, revert the release PR while keeping the slug stable.
