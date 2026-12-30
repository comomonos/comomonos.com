# Publish a game on comomonos.com

Add one folder under [games/](games/). GitHub Pages discovers it when the change reaches `main`. There is no catalog to register, custom launcher to build or homepage to edit.

## Standalone Vibes projects

For rough prototypes outside the homepage galleries, copy a complete web build to `vibes/<folder>/`. Include a plain `index.html` and use relative paths for the project's own CSS, JavaScript and other assets. No metadata, cover, ROM or shared player is required.

For example, `vibes/my-demo/index.html` becomes `https://comomonos.com/vibes/my-demo/`. GitHub Pages automatically lists each direct project folder with an entry page at `https://comomonos.com/vibes/`. Nested folders stay inside their project. The directory is unlisted on the homepage. Anyone with the URL can open it, so publish only trusted, public files.

Test the project URL directly in the [local preview](#check-the-folder). The raw server shows the filesystem listing. Check the [Pages output](#check-the-published-site) for the styled directory, navigation without JavaScript and any missing assets. Submit the folder in a website PR. The cartridge workflow below targets `games/`.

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
| `colorPalette` | For monochrome cartridges, four theme color keys from darkest to lightest for Color mode. A dual-mode ROM supplies native colors. Classic keeps its green display. |

See [Gritmoon](games/gritmoon/metadata.json) for a dual-mode cartridge that opens in Color, [Grimfish](games/grimfish/metadata.json) for a native Color game, [Gutshift](games/gutshift/metadata.json) for Advance and [Comomonos](games/comomonos/metadata.json) for a linked game.

Keep the slug and ROM extension stable during updates. The browser uses both for saves. The filename within the folder can change. Test the new cartridge with a copy of the previous release’s in-game save. If the save format changes, explain how players can carry their progress over.

Manual save states and autosaves also depend on the ROM version. After a ROM update, players can still export or delete older states. To resume one, they need the matching ROM. For games that support in-game saving, encourage players to save in the game before updating.

## Check the folder

From the website checkout, run these commands.

```sh
python3 _tools/check_games.py
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the gallery](http://127.0.0.1:8000/#games) or [Room 2](http://127.0.0.1:8000/#experiments). Reload after adding the folder. Check the card and direct play link, actual gameplay, the guide and its images, the ROM download and returning to the right section. The local preview reads Python's directory listing. The [Pages build](#check-the-published-site) renders static links and images and tests them separately.

## Development tools

For a game submission, Python 3 is enough to [check your folder and preview it](#check-the-folder). Use the tools you already have or match CI with [mise](https://mise.jdx.dev/). The [version file](mise.toml) pins Python and Node.js. Review it before trusting the checkout.

```sh
mise trust mise.toml
mise install
mise exec -- sh _tools/check.sh
```

The same checks run directly with `sh _tools/check.sh`. They use the standard libraries bundled with Python and Node.js. No package install is needed. When updating a runtime, change its pin in `mise.toml` and run the checks with the new version.

| Task | Tools |
| --- | --- |
| Offline checks | Python 3.9+, Node.js 22.7+ and a POSIX shell |
| Clean checkout and browser tests | Offline tools, Python 3.12+ for committed archives, Git and Chrome or Chromium |
| Screenshots and videos | Python, Node.js and Chrome or Chromium. MP4 recording also uses FFmpeg. |
| Reproduce the Pages rendering | Docker and Python |
| Import a release | Python and the GitHub CLI for online imports |

## Check the published site

The [website check](.github/workflows/check-games.yml) runs on pull requests and pushes to `main`. It runs the offline checks on a clean checkout, boots every hosted cartridge, exercises the raw preview in a disposable browser and checks the output of the GitHub Pages image. On PRs it also plays a copy of that output under the preview URL path.

For local reproduction, follow the [isolated preview and Pages checks](.agents/skills/verify-comomonos-site/SKILL.md). The published galleries must have usable links without JavaScript. Check the original ROM download and any linked guide files after deployment.

## Pull request previews

When enabled, the [preview workflow](.github/workflows/pr-preview.yml) adds a **Play the preview** comment to PRs from branches in this repository targeting `main`. The comment and Actions summary link to the galleries, Vibes, the tested commit, checks, changed files and Pages deployment. Check the commit and UTC timestamp before reviewing. GitHub Pages can take a minute to serve a new revision.

The workflow updates the same comment after each successful check. A failed check leaves the previous preview in place. Closing or merging the PR removes its directory from Pages. Each push to `main` also checks for previews left behind by closed PRs. Fork PRs run the checks and can be [previewed locally](#check-the-folder).

Previews are public. Only use trusted branches with material suitable for publication in the preview repository's Git history. All previews share browser storage on `comomonos.github.io`, separate from saves and preferences on `comomonos.com`. Use a fresh browser profile when comparing saves across PRs.

### Enable previews

1. Create a public `comomonos/site-previews` repository with a small `index.html` on `main`. In **Settings → Pages**, choose **Deploy from a branch**, `main` and `/ (root)`. Leave the custom domain empty. Check that `https://comomonos.github.io/site-previews/` serves that page without redirecting to production.
2. Add **only** `site-previews` to the [website App's selected repositories](#configure-the-website-once) alongside its current selections. The publisher requests a temporary token with **Contents** write access scoped to that repository. Keep the App key in the website repository.
3. Once both workflows are on website `main`, set the **comomonos.com** Actions repository variable `COMOMONOS_PR_PREVIEWS` to `true`. Open a same-repository PR and check the link, a second push and cleanup after close. The website's production Pages settings stay unchanged.

To pause publishing, set the variable to `false`. This also pauses cleanup. Remove any remaining `pr-<number>/` directories from `site-previews` when retiring previews and remove that repository from the App installation. See [preview verification and recovery](.agents/skills/verify-comomonos-site/references/pages.md#pull-request-previews) for a failed update.

## Submit from a game repository with GitHub Actions

For an existing game, use [automatic releases](#automatic-game-releases). The [example workflow](.github/examples/publish-comomonos.yml) proposes a new game folder in a website PR. The example is inactive here.

### For any contributor

Build `dist/my-game/` in your own repository using the format above. You can upload the folder as a [workflow artifact](https://github.com/actions/upload-artifact), download it into `games/my-game/` in your fork of this website, and open a PR. This works without access to the website's credentials.

### For trusted projects with website write access

1. Copy the [workflow](.github/examples/publish-comomonos.yml) to `.github/workflows/publish-comomonos.yml` on your game repository's default branch. Set `SLUG` to your folder name. Supply the entire release in `dist/<slug>/` or insert your build step before the release check. The example refuses existing folders. Include all required artwork, guide files and extra downloads.
2. Arrange access with the website maintainers. The source repository's [GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token) is scoped to the source repository. Use a separate site-only App for this example. Never share the release importer key. Request a [GitHub App installation token](https://github.com/actions/create-github-app-token) limited to `comomonos/comomonos.com` with **Contents** and **Pull requests** set to read and write.
3. In the game repository, create a protected [environment](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) named `comomonos`. Set the environment variable `COMOMONOS_APP_CLIENT_ID` and environment secret `COMOMONOS_APP_PRIVATE_KEY`. Restrict it to trusted release branches and require review where available. App access covers the website repository, beyond a single game folder. Keep the key out of untrusted builds and pull requests.
4. Choose **Actions → Propose a Comomonos release → Run workflow** on the approved branch. The job checks the package, stages only `games/<slug>/`, and opens a PR with the source commit. An unchanged release exits without a PR.
5. Review the diff, the website's **Check game folders** result and the [playable preview](#pull-request-previews) before merging. Check the direct URL after deployment. To roll back, revert the release PR while keeping the slug stable.

## Automatic game releases

The [website workflow](.github/workflows/sync-releases.yml) checks the latest **published, stable GitHub release** of each enrolled game at minute 17 of every hour. Game projects keep their existing builds and itch.io publishing. A pushed commit, draft or tag alone does not publish to the website.

| Source under `comomonos/` | GitHub release asset | Files updated under `games/<slug>/` |
|---|---|---|
| `gritmoon` | `gritmoon-v0.4.zip` containing `gritmoon-v0.4.gbc` | `gritmoon.gb`, which keeps the `.gb` save key |
| `comomonos` | `Comomonos-1.1.1-web.zip` | `game.js`, `game.wasm` and the loading byte count in `runtime.html` |
| `grimfish` | `grimfish-v0.5.0.gbc` | `grimfish.gbc` |
| `grimgate-dx` | `grimgate-dx-v0.5.0.gbc` | `grimgate-dx.gbc` |

Use the new version in the example names above. Use tags like `v1.2` or `v1.2.3` and attach the complete asset before making the release latest. Keep the release and tag immutable. The website ignores installers, embedded web players and archive paths outside the named files. The website owns all artwork, metadata, guides, CRT controls and links. Vibes and experiments remain independent.

### Configure the website once

1. Register a dedicated private GitHub App in the organization. Disable webhooks. Install it only on the four game repositories above, `comomonos.com` and the optional [preview repository](#enable-previews). Grant repository **Contents** and **Pull requests** read/write. No administration, workflow editing or branch protection bypass is needed. The App key can issue tokens with these permissions across all selected repositories. Limit access to trusted website maintainers.
2. On **comomonos.com** under **Settings → Secrets and variables → Actions**, save the PEM as secret `COMOMONOS_APP_PRIVATE_KEY`. Save the App client ID as variable `COMOMONOS_APP_CLIENT_ID`. This variable activates scheduled imports. Set variable `COMOMONOS_SYNC_PAUSED` to `true` to suspend the schedule during setup or recovery. Keep the key out of source projects and jobs that run PR code.
3. In **Actions → Sync game releases → Run workflow**, select `main`, choose `gritmoon` and keep **preview** checked. Check the log, repeat for `all` and clear the pause when ready. Uncheck preview to import immediately. Manual runs still work when the schedule is paused.
4. Only the source reader gets a token for the selected game, with read-only Contents. After validation, a separate token scoped to the website creates a branch and PR. GitHub runs [Check game folders](.github/workflows/check-games.yml), including the Pages build. Keep **Allow rebase merging** enabled on the website repository. The importer uses **Rebase and merge** only if the PR head matches the checked commit and `main` still matches its parent. This works with the repository's auto-merge setting off and respects required reviews. Merging to `main` triggers Pages. Verify the direct game link and download after deployment.

### Reproduce and recover

From a disposable website checkout, use an authenticated GitHub CLI with read access to the game. The following commands update local files only.

```sh
python3 -B .agents/skills/publish-comomonos-game/scripts/sync_releases.py gritmoon
sh _tools/check.sh
git diff --stat
```

For offline testing, append `--asset /path/to/gritmoon-v0.4.zip --tag v0.4 --sha256 <digest>` using the 64 hex digits shown on GitHub. Start from the previous release to test extraction. An identical [tag and digest](.github/game-releases.json) skips the download. The [importer](.agents/skills/publish-comomonos-game/scripts/sync_releases.py) rejects a changed asset under an existing tag or an older version. Test the previous save and [build with Pages](#check-the-published-site).

A failed check leaves the PR for inspection. Fix and review it manually, or close the PR and remove its release branch before retrying. The workflow never overwrites an existing branch. For a rollback, pause the schedule, revert the release PR including its digest, and check the deployed game. Resume after a corrected release is latest. Retire the adventure's legacy website deploy key once the new importer is working.

### Enroll another project

Submit the original folder first. Arrange a stable release asset name and keep the website slug and ROM extension unchanged. Add the source to the workflow choices, matrix and source check, define the exact asset and destination in the importer, and add tests for the new format. Record the verified starting release tag and archive or ROM digest in `.github/game-releases.json`. Extend App access to the approved source, then preview the next release before allowing automatic updates. Review any change to the mapper, save format or executable web runtime with the maintainers.
