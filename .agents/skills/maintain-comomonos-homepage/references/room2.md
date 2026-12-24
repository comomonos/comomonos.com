# Room 2 in 3D

[/games/comomonos/room2/](../../../../games/comomonos/room2/) is the basement as a 3D room. It reads the experiments, covers, ROMs and
emulator of the website, so a new experiment appears there without a change.

- `?webgl` and `?webgpu` in the address select the renderer. Firefox gets WebGL 2 without them, because its WebGPU code can
  crash the whole browser.
- The desk in the basement is markup in `index.html`. `portal.css` draws it and `portal.js` zooms into the PC and back.
- `dos.js` shows the loading screen, a program on that PC. `main.js` prints a line for each console.
- `desk.js` builds the desk from `desk-parts.png`. `desk.png` is the same desk for the website.
- `computer.js` joins the PC to the room: `terminal.js` is its text screen, `disk.js` holds its files and `shell.js` its commands.
  The games on the disk are only names and never start. `localStorage` keeps the changes to the disk under `room2/disk`.
  `FORMAT C:` bricks the PC for good in that browser. `?disk=new` in the address repairs it.
- `letters.js` holds the font of the lines. A new line can need a new letter there.
- `lines.js` holds the courier's lines. The lines have no voice clips.
- One world unit is one pixel of the website's room art. Consoles have half that size.
- Browser modules load without a build step. Keep that: the website allows no build.
- `consoles.js` repeats the screen and button positions of `assets/machines.svg` from the website. A new device needs an
  entry there.
- Use `retro()` for new solids with faces about `CELL` units across. Only corner lights affect these materials.
- Every point of the floor needs a fixed camera in `shots` of `room.js` that shows the courier.

## PC and PSX graphics

- The room starts in PSX mode. Keep `?style=psx` and `?style=console` working. Use `?style=pc` for the original
  tall VGA pixels, 256-colour palette and nine courier poses per second. V, the PSX button and controller Select
  switch in place. Keep the keyboard shortcut out of the visible button, tooltip and loading screen.
- `speech.js` draws dialogue on a 320 × 320 texture page in PSX mode. Sample the active room rectangle from its
  top left before dithering and the CRT pass. The PC uses the finer overlay. Keep `#caption` live in both modes.
- In `main.js` the PSX picture runs at up to 30 frames per second with 15 courier poses. Landscape uses 320 × 240
  centred at 4:3. Portrait uses 320 lines and fits the width. Opening a device expands to the full window,
  restores sharp pixels and hands input to it.
- `createPicture()` lights and dithers the native frame before `tube()` draws the PSX picture at display resolution,
  capped at six output rows per source line. Scanlines and RGB stripes fade at low pixel densities. Keep the beam,
  glow and glass after the RGB555 conversion and bypass the tube for PC graphics and close-ups.
- Aim relative to the canvas rectangle. `aimThroughGlass()` and `tube()` share the curvature and rounded corners.
  Check taps near each edge, rejection of black corners, and the return from a device on both renderers.
- On the first switch to PSX, `room.js` builds and lights the shell in `lab.js`. It shares the PC room's bounds, devices
  and collision surfaces. Keep the right light shaft in sync with the flickering tube. The floor uses a 256 × 256
  texture page and two triangles per 60-unit plate so the painted lines visibly bend when the camera moves.
- The central shot has a lower PSX camera that follows the courier towards the desk. The wider field of view blends
  back to the device camera's angle during close-ups. Keep the handhelds and the 02 sign visible on arrival.
- `courier.js` stores the PC sprite samples with `findMiddles()` before mapping the painted face, uniform and parcel
  onto the PSX model. Both sets of coordinates refer to the same texture page for each blink state.
- `retro.js` rounds camera coordinates to quarter units and projected corners to whole pixels. It interpolates UVs,
  light and fog in screen space, modulates 5-bit texels with 8-bit corner colours and applies the PSX 4 × 4 signed
  dither before truncating to RGB555.
  The PSX covers in `consoles.js` are small nearest-filtered textures. Keep the PC covers filtered for legibility.
- Set `sortFaces:true` on a solid with fixed geometry to give each triangle one depth in `bakeLight()`. Keep per-pixel
  depth on the room shell, layered hardware and working displays so that screens stay visible at oblique angles.
- The [browser checks](../scripts/check_room2.mjs) exercise the switch and desk PC. Also drag past the yellow lines
  with both renderers, check the covers from the side, and open a handheld. V should leave active devices alone.

## three.js

Version 0.188.0 from <https://registry.npmjs.org/three/-/three-0.188.0.tgz>, minified. MIT License, see `three/LICENSE` in the folder of the room.

The npm package has no minified build of the WebGPU renderer. `three.webgpu.js` imports the other two files. After an
upgrade, minify the three files of the folder `build` of the package with terser 5.46.1:

```sh
for name in core nodes webgpu; do
  terser build/three.$name.js --module -c -m --comments '/@license/' -o games/comomonos/room2/three/three.$name.js
done
```
