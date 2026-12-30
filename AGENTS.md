# Primary directives

1. **Follow the approved North Star.** Only the user can change it. If work conflicts with a guideline, identify the conflict and offer a compatible approach. Pause the conflicting part until the user resolves it. Record explicitly approved wording here before implementing a change.
2. **Preserve the checkout.** Check `git status --short --branch` and recent history for the affected paths. Protect unrelated edits, saves and captures. Only push when requested.
3. **Keep the site self-contained.** No package install, build system, Nix, sibling checkout, agent or asset preparation is needed to play. GitHub Pages already runs Jekyll on `main`. Preserve the domain, exclusions and generated galleries.
4. **Use focused skills.** Read the relevant [project skill](#project-skills) even if automatic discovery is unavailable. Keep recurring tools in its `scripts/` and technical details in `references/`. Repair stale instructions and broken helpers as you use them, then rerun the affected workflow.
5. **Keep one home for each instruction.** Follow the [documentation responsibilities](#documentation-responsibilities). Update the owning document and its callers in the same change.
6. **Keep development tooling optional and reproducible.** The website must remain playable from a fresh checkout without installing development dependencies. Declare supported tool versions centrally. Keep scripts directly executable with standard tools and encapsulated within their owning skills. Use CI as the reference verification environment. Contributors may choose their own local environment.
7. **Never change a published URL.** Other sites may link directly to any page or file. If you move or rename one, always leave a permanent redirect from the original URL to the new location.

## Approved North Star guidelines

1. **Keep the website static and self-contained.** A fresh checkout must be playable with a simple HTTP server. Require no installation, compilation, bundling or asset generation.
2. **Preserve the treehouse identity.** Maintain the continuous pixel-art world, its rooms, characters, animations and visual storytelling.
3. **Make the hardware part of the experience.** Present games through recognizable, realistic and interactive devices while allowing an unobstructed gameplay mode.
4. **Respect the original pixels.** Preserve native resolutions, aspect ratios, accurate pixel alignment and appropriate display effects.
5. **Make every game accessible.** Support desktop, mobile, tablet, keyboard, controller and touch wherever applicable.
6. **Protect player progress.** Preserve save compatibility, stable game identifiers, existing URLs and locally stored preferences.
7. **Keep games independent.** Adding a game should normally require only its own folder. Preserve automatic discovery and shared player functionality.
8. **Keep the website lightweight.** Load games, instructions and large assets on demand. Preserve usable static gallery links without JavaScript.
9. **Keep publishing under website control.** Import verified game releases while preserving website-owned artwork, instructions, launchers and presentation.

## Documentation responsibilities

| Home | Readers and scope | Update when |
| --- | --- | --- |
| [README.md](README.md) | Players and people running the site locally. Introduce the games, controls, saves and simple preview. | Playing or starting the site changes. |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Contributors and maintainers. Own the package format, metadata, validation, submission, publishing and rollback procedures. | A submission, validation or release workflow changes. |
| [AGENTS.md](AGENTS.md) | Agents. Own approved principles, working agreements, document ownership and the skill index. | The user approves a principle or the working agreements or skill index change. |
| [Project skills](#project-skills) | Agents working on a specific subsystem. Own implementation notes, detailed verification, troubleshooting and reusable development tools. | Code, commands, limitations or repeated tasks change. |

Link to the owning document for details. Review affected links and examples when moving a tool. Keep transcripts, credentials, personal paths and temporary output outside the repository.

## Development

Reuse a local preview or run `python3 -m http.server 8000 --bind 127.0.0.1` from the root. The server exposes the working tree including repository-only files. Keep it on loopback. Run `sh _tools/check.sh` for offline checks. [mise.toml](mise.toml) pins the CI runtimes. See [optional setup](CONTRIBUTING.md#development-tools) and the [verification skill](.agents/skills/verify-comomonos-site/SKILL.md) for clean checkouts, browser tests and Pages output.

## After every iteration

Verify the affected behavior and documentation. Report checks and remaining gaps. For site work include a clickable link to the affected page or game on the running preview. Record the reason for non-obvious changes and any outstanding verification in the commit or PR.

## Project skills

- [Maintain the homepage](.agents/skills/maintain-comomonos-homepage/SKILL.md) for treehouse art, discovery, gallery interaction and the chase.
- [Maintain the treehouse world](.agents/skills/maintain-comomonos-treehouse/SKILL.md) for the side-scrolling treehouse, its art export, level, route finder and playable machines.
- [Maintain the adventure CRT](.agents/skills/maintain-comomonos-crt/SKILL.md) for the monitor, SDL capture, on-screen display and pointer alignment.
- [Maintain the shared player](.agents/skills/maintain-comomonos-player/SKILL.md) for mGBA, controls, saves, rendering and hardware.
- [Add a game](.agents/skills/add-comomonos-game/SKILL.md) for new folders, metadata, order, artwork or itch.io links.
- [Host a game](.agents/skills/host-comomonos-game/SKILL.md) for ROM updates, save compatibility and standalone exports including Vibes.
- [Write a guide](.agents/skills/write-comomonos-guide/SKILL.md) for illustrated instructions, menus and palettes.
- [Add a device](.agents/skills/add-comomonos-device/SKILL.md) for hardware sprites and pixel alignment.
- [Publish releases](.agents/skills/publish-comomonos-game/SKILL.md) for imports, GitHub Actions, onboarding and rollback.
- [Verify the site](.agents/skills/verify-comomonos-site/SKILL.md) for offline checks, isolated previews, browser regressions and Pages.
- [Capture the site](.agents/skills/capture-comomonos/SKILL.md) for screenshots, custom demonstrations, recent changes and general tours for Signal.
