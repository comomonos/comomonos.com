#!/bin/sh
# Offline checks shared by a fresh checkout and the website PR workflow.
set -eu
cd "$(dirname "$0")/.."

python3 -B -m unittest discover -s _tools
python3 -B _tools/check_games.py
node _tools/check_cartridges.cjs
node _tools/check_display.mjs
node _tools/check_states.mjs

# Validate the adventure export without executing the downloaded code.
node --check games/comomonos/game.js
node -e "new WebAssembly.Module(require('node:fs').readFileSync('games/comomonos/game.wasm'))"
echo "Checked the adventure runtime"
