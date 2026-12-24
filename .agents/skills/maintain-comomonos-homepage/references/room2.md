# Room 2 in 3D

[/games/comomonos/room2/](../../../../games/comomonos/room2/) is the basement as a 3D room. It reads the experiments, covers, ROMs and
emulator of the website, so a new experiment appears there without a change.

- `?webgl` and `?webgpu` in the address select the renderer. Firefox gets WebGL 2 without them, because its WebGPU code can
  crash the whole browser.
- The room looks like a game for an early PC. `?style=console` or the V key switches to the look of a console from 1996.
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
- `retro.js` holds the look: a picture of 240 lines, corners that snap to a grid, warped textures, baked corner light and
  15-bit colour. An open console switches the look off, so that the game shows every pixel.
- A new object uses `retro()` for the material and faces of at most `CELL` units. Real lights and shadows have no effect.
- Every point of the floor needs a fixed camera in `shots` of `room.js` that shows the courier.

## three.js

Version 0.188.0 from <https://registry.npmjs.org/three/-/three-0.188.0.tgz>, minified. MIT License, see `three/LICENSE` in the folder of the room.

The npm package has no minified build of the WebGPU renderer. `three.webgpu.js` imports the other two files. After an
upgrade, minify the three files of the folder `build` of the package with terser 5.46.1:

```sh
for name in core nodes webgpu; do
  terser build/three.$name.js --module -c -m --comments '/@license/' -o games/comomonos/room2/three/three.$name.js
done
```
