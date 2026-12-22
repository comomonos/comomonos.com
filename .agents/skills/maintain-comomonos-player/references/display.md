# Display and hardware

[display.js](../../../../assets/player/display.js) stores overrides across games. Mobile defaults use fractional scaling and show the Game Boy case. Desktop defaults use integer scaling and hide the case. The adventure starts with the monitor hidden and the CRT filter off on all platforms. Reset removes display overrides without touching sound, input or saves.

For Game Boy fullscreen, request the document root because the player is a modal dialog. Keep the switch in sync with browser exits and leave fullscreen on teardown only when the player started it. Check denial without a browser gesture, unsupported browsers and the visible hints for disabled options. Fullscreen is never saved as a preference.

[scale.js](../../../../assets/player/scale.js) compares spare width and height at the largest fitting scale, including the housing when shown. Use side columns when they fit and the horizontal margins are larger. Keep the same groups in both layouts, with Pause and Save states on the right. Check toolbar clearance against touch controls on short screens.

Integer scaling operates on physical pixels, including fractional browser zoom. Disable rotation when only one orientation fits and show the 1× warning if none fits. Keep the shader preference while suppressing the effect below 3×. Check the game canvas bounds and origin at fractional pixel ratios.

[screen.js](../../../../assets/player/screen.js) has WebGL and software paths. Verify 160 × 144 for GB and GBC and 240 × 160 for GBA. Switching a .gb device updates the shell and palette in place, even when paused. Gritmoon's header selects native Color pixels despite its .gb extension. Classic maps brightness to four green shades.

Use physical hardware references for proportions, materials, shadows, recessed controls and button travel. [handheld.css](../../../../assets/player/handheld.css) places horizontal Select and Start under the D-pad on Classic and under A and B on Color. [advance.css](../../../../assets/player/advance.css) covers wide and folding layouts. Check thumb targets, the full housing and toolbar clearance after resize and rotation.
