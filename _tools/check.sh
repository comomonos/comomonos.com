#!/bin/sh
# Stable shortcut for local checks.
exec sh "$(dirname "$0")/../.agents/skills/verify-comomonos-site/scripts/check.sh" "$@"
