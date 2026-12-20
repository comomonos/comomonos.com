# Battery saves and snapshots

[emulator.js](../../../../assets/player/emulator.js) uses the slug and ROM extension for the `<slug>.<extension>/sram` battery key. Preserve the legacy JSON `/extram` and standalone Advance import paths. Changing the displayed device or filename must leave the original key intact. Verify updates with a copy of the previous release's save.

[state-store.js](../../../../assets/player/state-store.js) keeps metadata and snapshots in separate IndexedDB stores, written together. Check the ROM revision before restoring a machine snapshot. Retain the option to export or delete incompatible saves. Use a disposable browser profile. Test export/import, damaged data and isolation between games.

[states.js](../../../../assets/player/states.js) waits before playing the first frame when a compatible save exists. Continue restores the newest one. Dismissing the preview starts over. Dismissing Load other returns to the preview. Visiting the title screen alone must leave the previous autosave intact, so isolate real gamepads during automation. After gameplay or restore verify periodic autosave, pause, leave and reload. The saved frame includes external video pixels. Render the preview at one physical pixel per native pixel with no smoothing.

Run [check_states.mjs](../scripts/check_states.mjs) for frame restoration, including after a fresh boot. Use the [browser checks](../../verify-comomonos-site/SKILL.md) for user-facing state management.
