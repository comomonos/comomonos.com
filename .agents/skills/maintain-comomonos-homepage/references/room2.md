# Room 2 in 3D

[/games/comomonos/room2/](../../../../games/comomonos/room2/) opens the lab. Add `#treehouse` for the standalone entrance
upstairs. Both floors use the site's game folders, artwork and emulator. See the [player controls](../../../../README.md#explore-in-3d).

## Both floors

- `index.html` starts the loading screen and imports `main.js` inside the error handler. Keep import failures
  inside that handler so the player can retry. List each room module in the import map. When changing shared
  exports, bump the room's `?v=` values together. The browser may still have old modules cached from several releases ago.
  Check a return visit with cached scripts as well as a fresh profile.
- `consoles.js` reads both sets of cards from the generated homepage or the game folders on a plain Python server.
  Keep the site order within each floor. The Games dialog in `library.js` uses the very same devices and their covers.
  Only a selection may load a ROM or the adventure. The flask rotates the lab colors only.
- `main.js` moves the courier and shadow between scenes. Bake the courier once before the first move so sorted PSX faces
  have their triangle centers. Each floor has its own camera shots, walkable bounds, obstacles and buttons in `#things`.
  The last button on each floor is the ladder or hatch. Its spot is the starting point for the climb on that floor.
- `treehouse.js` stages a treetop freight station. Four consoles stand against the sunset. Further releases get
  pairs of places along the sides. Keep the hatch opening aligned with the climb in `main.js`. `canopy.js` paints
  the skyline, fronds, boards, postal badges and Lobo's game.
- Small flocks of swallows alternate between the two ends of the deck. Check the first crossing under the
  sign about five seconds after opening `#treehouse`, then watch above the troop about twelve seconds later.
  Reduced motion hides the flock and leaves the distant calls audible.
- `workshop.js` places the troop, props and dialogue shots. `crew.js` builds four jointed models with painted
  expression pages and individual gestures. Keep the separate security monitor joke in `cabin.js` and `troop.js`.
- `lines.workshop` contains original exchanges for the freight deck. `createChatter` in `speech.js` keeps separate
  sets for the deck and the monitor. Play an exchange automatically about a second after arrival. Leave 8–14 seconds
  between exchanges and use each at most once per visit. Walking, turning and changing graphics must leave the
  dialogue running and the courier visible. Opening Games or a device, climbing and leaving stop the exchange.
- The two monkeys turn towards each other. Their voices follow their positions in stereo without the floor filter.
  Their mouths follow short samples of the decoded voice, falling back to caption time when muted. Check both
  standard and reduced motion. A turn's optional `cue` plays once even when the caption spans two cards.
- Tapping a monkey starts a close-up of the first exchange they lead. A turn's optional `view` selects a prop
  shot from `portraits`. Only these close-ups take over the walking camera. Return to the room at the end of the
  exchange or when the player moves, taps the picture or presses Escape.
- `treehouse.js` uses the same gusts for the fronds, loose leaves and the stereo rustle in `sound.js`.
  Strong gusts at the west rail release leaves that tumble across the deck. Two leaves settle on the boards
  at each end. Walk through a settled leaf with the arrow keys or tap the boards by it. The courier should
  flick one boot and the leaf should tumble with a single soft rustle over the wooden footsteps. Check that
  it stays where it lands, can be kicked again and lifts from its new spot when the next gust arrives.
  Standing still, turning and passing an airborne leaf should make no rustle.
  Keep the landing spots away from the hatch, metal runners and stands. Check the free camera and far rail.
  Keep the leaves out of game and dialogue close-ups. Reduced motion
  hides the loose leaves and stills the fronds while the wind continues.
  Listen for stronger gusts near the rails and distant bird calls
  from either side. Check that the wind, birds, airship and fan soften under speech and fade out on entering
  the lab or starting a game. Return upstairs and check for duplicate sounds. Test mute and the first tap.
  At each footfall, listen for a hollow wooden knock upstairs, a metallic rung on the ladder and a dry step in
  the lab. The deck builds eight short samples on first use and avoids repeating one on consecutive steps.
- `library.js` opens the site's adventure player in a same-origin frame. Route its back link and Escape from both
  the launcher and the SDL frame to the room. Keep Escape available to the adventure's own dialogs first.
- Test starting on each floor, walking in both directions, talking to the troop, switching graphics and using the Games
  dialog across floors with touch and a controller. Check direct clicks on the four devices in portrait and landscape,
  returning from the adventure and restoring a paused handheld after climbing. The [browser checks](../scripts/check_room2.mjs)
  also compare both shelves with the game folders on raw, generated and nested previews.

## Lab and dialogue

- `?webgl` and `?webgpu` in the address select the renderer. Firefox gets WebGL 2 without them, because its WebGPU code can
  crash the whole browser.
- The desk in the basement is markup in `index.html`. `portal.css` draws it and `portal.js` zooms into the PC and back.
- `dos.js` shows the loading screen, a program on that PC. `main.js` prints a line for each console. Direct visits
  to the treehouse use the same loading time to show the wordmark and dusk art.
- `desk.js` builds the desk from `desk-parts.png`. `desk.png` is the same desk for the website.
- `computer.js` joins the PC to the room: `terminal.js` is its text screen, `disk.js` holds its files and `shell.js` its commands.
  The games on the disk are only names and never start. `localStorage` keeps the changes to the disk under `room2/disk`.
  `FORMAT C:` bricks the PC for good in that browser. `?disk=new` in the address repairs it.
- `letters.js` holds the courier's 12-pixel font and the monkeys' 9-pixel font. Check new dialogue for missing
  letters in both sizes. Draw strokes on the pixel grid to keep them intact.
- `lines.js` pairs each remark and each turn in the conversation with one `voice/<clip>.mp3`. Write original
  dialogue for Room 2 and the treehouse. Keep the same cast as the adventure (the courier is `player`) and record
  new takes. Store only the finished 24 kHz mono MP3s here. Keep recording credentials outside the website.
- For a long remark, split the caption at a pause and set `at` to the time in seconds from the start of the trimmed clip.
  `speech.js` changes the caption without restarting the voice. It uses reading time when the voice is unavailable.
  `sound.js` loads just the current line. Apply the low-pass filter and quieter gain when the courier is downstairs
  and the voices come from the floor above.
- Each entry in `lines.upstairs` is a conversation written for the security camera. Pick a whole conversation
  at random, play the replies in order and wait 8–14 seconds before the next one. Play each at most once per visit.
  Closing the camera stops the voice and cancels the remaining replies. Reopening starts with a different exchange.
- Check the opening remark from the homepage PC, including a change of graphics during speech. Use a disposable browser
  profile for `FORMAT C:`. Lobo starts at the volume label prompt. Escape returns to the room without interrupting
  the conversation. Mark the disk as told only when all 13 turns finish. Repeat with mute on to check captions.
- One world unit is one pixel of the website's room art. Consoles have half that size.
- Browser modules load without a build step. Keep that: the website allows no build.
- `consoles.js` repeats the screen and button positions of `assets/machines.svg` from the website. A new device needs an
  entry there.
- Use `retro()` for new solids with faces about `CELL` units across. Only corner lights affect these materials.
- Every point of each floor needs a fixed camera in `shots` of `room.js` or `treehouse.js` that shows the courier.

## PC and PSX graphics

- The room starts in PSX mode. Keep `?style=psx` and `?style=console` working. `?style=pc` starts with the PC. V and
  controller Select switch in place. Keep both modes free of graphics indicators, mode buttons and shortcut hints.
  `data-graphics` on the root element names the mode for the browser checks.
- `speech.js` draws room and desk dialogue on a 320 × 320 texture page, one texel for each pixel of the room. Sample the
  active room rectangle from its top left before the colour reduction and the pass for the screen. Keep `#caption` and
  the PC's `#terminal` live separately in both modes.
- In `main.js` the room runs at up to 30 frames per second, with 15 courier poses for the PSX and nine for the PC. In
  landscape the picture is centred at 4:3: 320 × 240 for the PSX and 320 × 200 tall VGA pixels for the PC. Portrait fits
  the width with 320 or 270 lines. Both looks share one rectangle: switching must not resize the picture. Opening a device expands to the full window, restores sharp pixels and hands input to it.
- `createPicture()` lights and reduces the native frame before `tube()` or `monitor()` draws it at display resolution,
  capped at six or seven output rows per source line. Fine patterns fade at low pixel densities. Keep the beam, glow and
  glass after the colour reduction and bypass both screens in front of a device.
- Aim relative to `shown`, the size of the picture in the middle of the window. `aimThroughGlass()` shares the curvature
  and rounded corners in `TV` and `MONITOR` with the shaders. Check taps near each edge, rejection of black corners and of
  the case, and the return from a device on both renderers.

- Baked light has one attribute for each entry of `CIRCUITS` in `retro.js`: what always glows, the lamps on the switch and
  the lamp with the loose contact. Give a new lamp the circuit `mains` in `shine()` and hide its glow in `lamps`, both in
  `room.js`. The room starts in the dark, and the switch works in
  both modes. With reduced motion the lamps light without a blink.
- `watch.js` films the cabin above at 320 × 200 with its own palette, and only while its monitor is in view. The monitor
  shows the same picture from afar and as a close-up, in both modes. `tube()` draws it like an old security monitor. It
  replaces the screen effects of the room, which are off in close-ups.
- Draw camera conversations on the monitor's 320 × 200 caption texture. Sample it at the same curved coordinates
  as the picture before the scanlines and phosphor stripes. Keep the letters clear of the rounded corners. When the
  screen has fewer than two CSS pixels per scanline, use the fuller 12-pixel lettering for legibility.
- The camera looks down by sliding its picture so that walls stay upright. The direction keys, a finger or the mouse turn it.
- `cabin.js` is a scene of its own: the treehouse as a level of 1996, not a copy of the art of the adventure. Walls stand at
  angles, light falls in hard grey steps, and `floorLight()` paints pools and shadows with straight edges. Keep the troop,
  their things and their places as in `comomonos/comomonos`.
- The colours follow Duke Nukem 3D and not the adventure: half of the shades in `GRIME` of `watch.js` are greys and browns,
  there is no clean green or purple, and `grimy()` dulls what the lamps light. Half of the picture stays darker than a
  quarter of full brightness. Keep strong colours for fire, screens, the sign, warning stripes and Dago's red.
- `cabin-art.js` paints its textures in code. Keep them small, dirty and lit from the upper left, with about two units for
  each texel. Finer textures turn into noise at 320 × 200.
- `troop.js` models the four monkeys in code and renders them once into a page of flat sprites, four frames each. `cabin.js`
  adds the dark outline. With reduced motion the cabin holds still.

### The PC

- `monitor()` draws the whole window: the glass, the slope of the case that catches the light of the picture, a narrow plastic
  front, and darkness beside it. Keep the light of the picture on the slope and free of shapes. VGA doubled its 200 rows, so each row has two scanlines from
  about five display pixels per row, and one below that to avoid moiré. The monitor stays on during the way to a device
  while `power` fades the effects and the case leaves the window.
- On the first switch to the PC, `room.js` builds `cellar.js`. Its bounds match `lab.js`. `bake()` gives the shell light
  with shadows every `STEP` units. Add the box of a new solid to `blocks` in `room.js`, or it casts no shadow.
- `reflect()` renders the room upside down at 160 × 100 for the puddles, before each picture and not in front of a device.
  The water samples it in screen space. The water only slides its rows and has one
  strength. The rings of the drops are polygons.
- With reduced motion, `update()` in `cellar.js` holds the water, drops, steam and plinth lights still.
- Keep to what a PC game of the time could do: 256 colours, nearest texels, light in the vertices, sprites and additive
  polygons. The palette has 16 ramps of 16 shades in `retro.js`.

### The PSX

- On the first switch to PSX, `room.js` builds and lights the shell in `lab.js`. It shares the bounds, devices and
  collision surfaces of the PC. Keep the right light shaft in sync with the flickering tube. The floor uses a 256 × 256
  texture page and two triangles per 60-unit plate so the painted lines visibly bend when the camera moves.
- The central shot has a lower PSX camera. Both central cameras follow the courier towards the desk. The wider field of view blends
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
