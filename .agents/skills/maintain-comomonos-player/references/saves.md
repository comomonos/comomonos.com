# Battery saves and snapshots

[emulator.js](../../../../assets/player/emulator.js) uses the slug and ROM extension for the `<slug>.<extension>/sram` battery key. Preserve the legacy JSON `/extram` and standalone Advance import paths. Changing the displayed device or filename must leave the original key intact. Verify updates with a copy of the previous release's save.

[state-store.js](../../../../assets/player/state-store.js) keeps metadata and snapshots in separate IndexedDB stores, written together. Check the ROM revision before restoring a machine snapshot. Retain the option to export or delete incompatible saves. Use a disposable browser profile. Test export/import, damaged data and isolation between games.

[states.js](../../../../assets/player/states.js) restores the newest compatible manual save or autosave before the first frame. The player opens paused with Resume focused. Confirming Restart skips restoration. Check that Save states still loads older snapshots and that leaving before resuming or playing from the title screen preserves the previous autosave. Isolate real gamepads during automation. After gameplay verify periodic autosave, pause, leave and reload. The saved frame includes external video pixels. Render each list preview at one physical pixel per native pixel with no smoothing.

Run [check_states.mjs](../scripts/check_states.mjs) for frame restoration, including after a fresh boot. Use the [browser checks](../../verify-comomonos-site/SKILL.md) for user-facing state management.
