# Input and diagrams

[input.js](../../../../assets/player/input.js) merges keyboard, controller and individual touch sources. Test simultaneous movement and action, short taps, releasing on blur and Xbox View/Menu in standard and raw mappings. Advance adds shoulder buttons. [pointers.js](../../../../assets/player/pointers.js) shares D-pad geometry and gestures with the preview.

Browsers cannot enumerate physical keyboards. The initial mobile heuristic yields to an actual key press. Touch capability and the primary pointer can differ on hybrids. Keep unavailable tabs visible with an explanation. With the case hidden, a keyboard or controller normally hides touch controls. The always-show preference still needs touch capability.

[controls.js](../../../../assets/player/controls.js) previews input while the emulator is paused. Preserve focus and keyboard navigation when changing tabs and cycling selectors. Controller slots can have gaps. Use two controllers, switch between them, unplug the active one and reconnect. Long controller names must wrap above Layout. Check remembered layouts, rear labels and extra button conflicts. Diagrams describe mappings without changing them.
