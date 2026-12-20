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
