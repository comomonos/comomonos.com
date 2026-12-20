# Verify the published site

The [website check](../../../../.github/workflows/check-games.yml) runs for PRs and pushes to main. It tests a clean checkout before checking the GitHub Pages image. To reproduce the Pages step, run from the root with a fresh temporary destination.

```sh
site="$(mktemp -d)"
docker run --rm --network none --user "$(id -u):$(id -g)" \
  -v "$PWD:/src:ro" -v "$site:/site" \
  -e PAGES_REPO_NWO=comomonos/comomonos.com -e JEKYLL_ENV=production \
  --entrypoint github-pages ghcr.io/actions/jekyll-build-pages:v1.0.13 \
  build --source /src --destination /site
python3 _tools/check_games.py --site "$site"
node .agents/skills/verify-comomonos-site/scripts/check_browser.mjs "$site"
python3 -m http.server 8001 --bind 127.0.0.1 --directory "$site"
```

Open [the homepage](http://127.0.0.1:8001/) without JavaScript. Check order, links and covers for both galleries. Verify the [Vibes directory](http://127.0.0.1:8001/vibes/) separately. Keep its generated index free of a competing source file. Check [the exclusions](../../../../_config.yml), [CNAME](../../../../CNAME), adventure runtime and downloadable ROM bytes. Adding `.nojekyll` would skip gallery generation and repository-only exclusions. The browser check then exercises interactive behavior with JavaScript enabled.

For a release, verify actual deployed files and downloads separately using the [publishing skill](../../publish-comomonos-game/SKILL.md). A local rendering alone cannot establish that production updated.

## Pull request previews

After checking the original Pages output, run the following in the same shell. Serve the parent directory so a stray request to `/assets/` fails. The [preview helper](../scripts/prepare_preview.py) copies the published pages, omits the production domain and prefixes local paths in markup, CSS, modules and game metadata. Preserve external links, hash routes, emulator filesystem paths and downloadable files when extending it.

```sh
preview="$(mktemp -d)"
scripts=.agents/skills/verify-comomonos-site/scripts
base=/site-previews/pr-42
python3 "$scripts/prepare_preview.py" "$site" "$preview" "$base"
node "$scripts/check_browser.mjs" "$preview" "$base"
python3 -m http.server 8002 --bind 127.0.0.1 --directory "$preview"
```

Check [the nested gallery](http://127.0.0.1:8002/site-previews/pr-42/#games), the adventure return link and [Vibes](http://127.0.0.1:8002/site-previews/pr-42/vibes/). Verify static links without JavaScript and compare the ROM bytes with the original build.

Follow [preview setup](../../../../CONTRIBUTING.md#enable-previews) for the separate Pages site. Keep the [publisher](../../../../.github/workflows/pr-preview.yml) on trusted workflow code. Never check out a PR, run its artifact or grant the check job publishing credentials. Only the preview repository gets a root `.nojekyll` because its files have already been rendered. Queue all updates to its shared branch with [GitHub Actions concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency). Actionlint 1.7.12 reports the documented `queue: max` key as unknown.

If a preview is missing, match the PR head to the successful **Check game folders** run and check its `site-preview-<attempt>` artifact. The publisher skips stale builds, closed PRs and reopened cleanup requests. Inspect the preview repository's Pages deployment after the push. Re-run all check jobs for an open PR if the one-day artifact expired. A merge can close an automated release PR before publishing starts.

The `workflow_run` publisher uses the workflow on `main`. Test changes to the announcement on the next PR after merging. Compare the **Play the preview** comment with the publisher's run summary. Check the gallery and Vibes links, tested commit, checks, file count and line totals. Push another revision and confirm the same comment updates. Keep the hidden `comomonos-pr-preview` marker and the author check so the publisher edits only its own comment.

Use the ordinary `pull_request` close event for same-repository PRs. GitHub's [public repository policy](https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target#default-policy-for-pull_request_target) blocks `pull_request_target` by default. A push to `main` also checks existing preview directories against the current PR state. For missed cleanup, re-run the most recent **Publish PR preview** push run on `main`. Confirm that the PR comment is updated and its URL returns 404 after Pages deploys.
