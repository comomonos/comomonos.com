---
name: publish-comomonos-game
description: Import stable GitHub releases into comomonos.com, onboard a project, verify the website workflow or recover a failed deployment.
---

# Publish a game release

Read [Automatic game releases](../../../CONTRIBUTING.md#automatic-game-releases) and the [workflow](../../../.github/workflows/sync-releases.yml). Check the source's release job, the latest published asset and [recorded tag and SHA-256](../../../.github/game-releases.json). A tag can exist before a release succeeds.

## Existing imports

1. Reproduce in a disposable website checkout. Use the [importer](../../../_tools/sync_releases.py) with the selected slug. Supply an official asset, tag and GitHub digest together for an offline import. Never put tokens on the command line.
2. Confirm the diff contains only the release record and expected game files. Repeating the import should leave the tree unchanged. Check the original save key and a real save from the previous release. For the adventure verify both runtime files, the byte count, pause and CRT. Follow [hosting checks](../host-comomonos-game/SKILL.md).
3. Run `python3 -B -m unittest discover -s _tools`, `python3 _tools/check_games.py`, [the Pages build](../../../AGENTS.md#verify-the-published-site) and actionlint when available. Check the PR run and the deployed files after release.
4. Manual workflow dispatch defaults to preview. A live run can merge and deploy. Only dispatch, push, create a PR or merge with authorization. Leave failed release PRs for inspection. Follow the [recovery procedure](../../../CONTRIBUTING.md#automatic-game-releases).

## Onboarding

Use [Add a game](../add-comomonos-game/SKILL.md) for a first submission. The [example](../../../.github/examples/publish-comomonos.yml) is optional and only accepts a new folder. For ongoing updates, agree the public asset name and packaging with the project, add a restricted importer and tests, then register the verified baseline digest, matrix, manual choice and App access together. Keep release authority limited to trusted projects. Never copy the website App private key into a game repository.
