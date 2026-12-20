# Player lifecycle

[consoles.js](../../../../assets/consoles.js) reads the cards and selects the emulation platform by ROM extension. [player.js](../../../../assets/player/player.js) handles `#play/<slug>`, zoom, focus and navigation. Check a gallery launch with Back and a direct URL with reload. Both should return to the correct room. Preserve the difference between scrolling a gallery and tapping a device.

[index.html](../../../../index.html) owns the shared controls. Each toolbar shortcut opens a section of one dialog. [panels.js](../../../../assets/player/panels.js) manages section selection, arrow navigation, outside dismissal and preferences. Fetch instructions on first use and clear them on teardown. Check a second game for stale guide content or theme colors.

Playback requires a live emulator, a fitting screen and a visible document with no pause or panel. Switching tabs keeps the game paused. Closing the menu returns to its previous state, except when loading a save. Restart belongs under Pause with confirmation. Abort listeners and discard unfinished loads on exit.

[audio.js](../../../../assets/player/audio.js) routes the player and adventure through a shared volume preference. Check mute, unmute, the toolbar and tab icons, browser audio activation and tab backgrounding. Verify that the adventure's internal volume controls remain independent.
