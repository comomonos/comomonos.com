# Display and hardware

[display.js](../../../../assets/player/display.js) stores overrides across games. Mobile defaults show the device and follow the viewport with fractional scaling. Desktop defaults hide the case and use integer scaling. Reset removes display overrides without touching sound, input or saves.

[scale.js](../../../../assets/player/scale.js) compares space above and beside the game for one toolbar row or two single columns. Integer scaling operates on physical pixels, including fractional browser zoom. Measure the housing when shown, fit the largest allowed multiple, disable rotation when only one orientation fits and show the 1× warning if none fits. Keep the shader preference while suppressing the effect below 3×. Check the game canvas bounds and origin at fractional pixel ratios.

[screen.js](../../../../assets/player/screen.js) has WebGL and software paths. Verify 160 × 144 for GB and GBC and 240 × 160 for GBA. Switching a .gb device updates the shell and palette in place, even when paused. Gritmoon's header selects native Color pixels despite its .gb extension. Classic maps brightness to four green shades.

Use physical hardware references for proportions, materials, shadows, recessed controls and button travel. [handheld.css](../../../../assets/player/handheld.css) places horizontal Select and Start under the D-pad on Classic and under A and B on Color. [advance.css](../../../../assets/player/advance.css) covers wide and folding layouts. Check thumb targets, the full housing and toolbar clearance after resize and rotation.
