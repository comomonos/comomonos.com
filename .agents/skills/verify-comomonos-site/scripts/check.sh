#!/bin/sh
# Offline checks shared by a fresh checkout and the website PR workflow.
set -eu
cd "$(dirname "$0")/../../../.."
for tool in python3 node; do
  if ! command -v "$tool" >/dev/null 2>&1; then
    echo "Missing $tool. See Development tools in CONTRIBUTING.md or run mise install and mise exec -- sh _tools/check.sh." >&2
    exit 1
  fi
done

skills=.agents/skills
site=$skills/verify-comomonos-site/scripts
player=$skills/maintain-comomonos-player/scripts
python3 -B -m unittest discover -s "$skills/publish-comomonos-game/scripts"
python3 -B -m unittest discover -s "$site"
python3 -B "$site/check_docs.py"
python3 -B "$site/check_games.py" "$@"
node "$player/check_cartridges.cjs"
node "$player/check_display.mjs"
node "$player/check_states.mjs"
node "$skills/maintain-comomonos-treehouse/scripts/check_level.mjs"

# Validate the adventure export without executing the downloaded code.
node --check games/comomonos/game.js
node -e "new WebAssembly.Module(require('node:fs').readFileSync('games/comomonos/game.wasm'))"
echo "Checked the adventure runtime"
