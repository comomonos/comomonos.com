---
name: maintain-comomonos-player
description: Maintain the shared mGBA player, menus, save compatibility, device layouts, pixel scaling, audio, input and game navigation.
---

# Maintain the shared player

Use the relevant reference before changing the player. Keep game-specific content in [game folders](../../../games/) and the shared engine in [assets/player/](../../../assets/player/).

- [Architecture](references/architecture.md) covers launch, navigation, the shared menu, audio and teardown.
- [Display](references/display.md) covers hardware, orientation, physical pixel alignment, palettes and shader limits.
- [Controls](references/controls.md) covers input detection, touch gestures and controller diagrams.
- [Saves](references/saves.md) covers battery migration, state compatibility, thumbnails and automatic restoration.

Check Gritmoon for a dual-mode .gb, Grimfish for Color, Gravebell for Classic and Gutshift for Advance. The two Ashgate editions have separate identities. Avoid slug-specific branches. Preserve runtime credits and license notices.

Use the [site checks](../verify-comomonos-site/SKILL.md) and test the changed interaction on a phone and desktop. The [adventure CRT](../maintain-comomonos-crt/SKILL.md) shares menu, display and sound code but runs its own SDL export.
