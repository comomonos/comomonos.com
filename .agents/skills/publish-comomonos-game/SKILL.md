---
name: publish-comomonos-game
description: Package a game from another repository for comomonos.com and set up or troubleshoot GitHub Actions that propose a website release PR.
---

# Publish from a game repository

Read [the publishing guide](../../../CONTRIBUTING.md#submit-from-a-game-repository-with-github-actions) and [example workflow](../../../.github/examples/publish-comomonos.yml). Check the target site's current default branch and package layout before adapting the workflow.

1. Identify the source build command, exact output ROM, stable slug and current website folder. Assemble the complete public folder in `dist/<slug>/` in the game repository. Preserve assets and downloads that are still required. The example synchronizes the whole folder and removes stale files in its proposed branch.
2. For outside contributors, package a release artifact for a fork PR. For trusted repositories, copy the example to the game repository's workflows directory and adapt its slug and packaging step. Keep website credentials in a protected GitHub environment. Use the names documented in the guide. Never embed a private key or expose it to untrusted PR code.
3. In a disposable website checkout, copy the folder, run `python3 _tools/check_games.py` and [build the site](../../../AGENTS.md#verify-the-published-site). Check the staged path list, the actual cartridge, instructions, links and save identity. Lint the workflow when actionlint is available.
4. Keep the example inactive here. Only dispatch a workflow, push, create a PR or merge when authorized. A website PR proposes changes. Merging into `main` deploys them. Verify the public link after an authorized deployment.
