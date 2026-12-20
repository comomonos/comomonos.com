---
name: publish-comomonos-game
description: Import stable GitHub releases into comomonos.com, onboard a project, verify the website workflow or recover a failed deployment.
---

# Publish a game release

Use Python 3 for importer tests and offline assets. Live imports also require the authenticated GitHub CLI. Read [Automatic game releases](../../../CONTRIBUTING.md#automatic-game-releases) and the [workflow](../../../.github/workflows/sync-releases.yml). Check the source's release job, the latest published asset and [recorded tag and SHA-256](../../../.github/game-releases.json). A tag can exist before a release succeeds.

## Existing installation

The website already uses the Comomonos Release Sync GitHub App. Keep its credentials in website Actions. The adventure repository's old direct deployment was removed. Use the [workflow history](https://github.com/comomonos/comomonos.com/actions/workflows/sync-releases.yml) and [release records](../../../.github/game-releases.json) to establish current state before changing configuration.

The optional [PR preview publisher](../../../CONTRIBUTING.md#pull-request-previews) uses the same App with a separate token limited to the preview repository. The importer waits for the website checks. Preview publication runs independently and can be skipped if the PR has already merged.

The initial [preview](https://github.com/comomonos/comomonos.com/actions/runs/50280167756) and [live run](https://github.com/comomonos/comomonos.com/actions/runs/50280411152) found all four games current. That verified read access and the unchanged case. To confirm the write path, look for a later release PR, its check on the exact head, the merge, Pages deployment and the actual served bytes. A green run with no changes cannot establish that sequence. Use a real release for verification.

## Existing imports

1. Reproduce in a disposable website checkout. Use the [importer](scripts/sync_releases.py) with the selected slug. Supply an official asset, tag and GitHub digest together for an offline import. Never put tokens on the command line.
2. Confirm the diff contains only the release record and expected game files. Repeating the import should leave the tree unchanged. Check the original save key and a real save from the previous release. For the adventure verify both runtime files, the byte count, pause and CRT. Follow [hosting checks](../host-comomonos-game/SKILL.md).
3. Run `python3 -B -m unittest discover -s .agents/skills/publish-comomonos-game/scripts`, `python3 _tools/check_games.py`, [the Pages build](../verify-comomonos-site/references/pages.md) and actionlint when available. Check the PR run and the deployed files after release.
4. Manual workflow dispatch defaults to preview. A live run can merge and deploy. Only dispatch, push, create a PR or merge with authorization. Leave failed release PRs for inspection. Follow the [recovery procedure](../../../CONTRIBUTING.md#automatic-game-releases).

## Onboarding

Use [Add a game](../add-comomonos-game/SKILL.md) for a first submission. The [example](../../../.github/examples/publish-comomonos.yml) is optional and only accepts a new folder. For ongoing updates, agree the public asset name and packaging with the project, add a restricted importer and tests, then register the verified baseline digest, matrix, manual choice and App access together. Keep release authority limited to trusted projects. Never copy the website App private key into a game repository.

The [release registry](../../../.github/game-releases.json) limits scheduled imports. Gallery discovery and cartridge tests read the game folders independently. Keep experiments and Vibes out of automated imports. Never deploy from a game repository straight to website `main`. Keep examples under `.github/examples/` and active workflows under `.github/workflows/`.
