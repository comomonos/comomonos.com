---
name: maintain-comomonos-treehouse
description: Change the side-scrolling treehouse world, its drawing scripts, level, courier, camera, route finder or playable machines.
---

# Maintain the treehouse world

Open the [local treehouse](http://127.0.0.1:8000/games/comomonos/treehouse/). It is a self-contained 2D platformer. The games and experiments are cabinets in one world that scrolls for ever to every side. Keep [Room 2](../maintain-comomonos-homepage/references/room2.md) separate. See [playing the platformer](../../../README.md#run-through-the-treehouse) for controls.

## Keep its own identity

- The courier is the player. The four monkeys are together in the main room, each busy with something. No monkey belongs to a game.
- Draw everything for this world. Use nothing from the point and click adventure and no console from the website. Each machine is built from the world of its game and keeps a screen, a cross and two buttons.
- The look is an arcade game of the early eighties with more colours and dithered shading: a black sky with stars, bright flat shapes, dark outlines. Keep it away from Donkey Kong: no sloping girders, no blue ladders, no barrels.
- Give each machine a little biome of its own. Connect the terrain so there is an easy way in and a faster line for a skilled player. Lay bananas along the jumps, climbs, dashes and rides.
- Nothing hurts and nothing is lost. The world is a floating island, and the sky below it is the sky above the tree. Keep the pit, the treetop rope, the cave above the moon, the waterfall, the crypt hatch and the rope to the express line open.
- The names of all games are on the page at every zoom, on the machine or at the edge with an arrow. A click on one always sends the courier there. Nothing may cover them.
- The first banana starts a clock and the last one stops it. Then a popup shows the time, and “Try again” starts from the beginning. A click or a tap on a banana fetches it, so a hunt never needs a keyboard. Every new banana must be in reach of the route finder.
- Everybody talks as in the adventure and in Room 2. [lines.js](../../../games/comomonos/treehouse/lines.js) says how each one speaks. Write new lines in the same voice, and show them to the user. They have no voice clips.
- Ask before adding other text or another feature.

## Draw and export

The pictures come from Python scripts with NumPy and Pillow. Playing needs neither.

| Script | Draws |
| --- | --- |
| [kit.py](scripts/kit.py) | Colour ramps, dither, brushes and the small capitals. A layer is a loop in both directions: what leaves it on one side comes back on the other |
| [world.py](scripts/world.py) | The far and the near hills, the world, the near water, and the level behind them |
| [machines.py](scripts/machines.py) | The cabinets in the world |
| [panels.py](scripts/panels.py) | The close view of each cabinet with its buttons |
| [sprites.py](scripts/sprites.py) | The moving figures, drawn with letters. The script adds the outline and the light |

Run `python3 -B .agents/skills/maintain-comomonos-treehouse/scripts/export.py` after a change. It writes [art](../../../games/comomonos/treehouse/art/) in a few seconds. Never edit those files by hand. The brush that draws a branch or the ground also records where the courier can stand, so the picture and the level cannot drift apart. The world is 3200 × 1120 pixels. Its right end meets its left end, and its bottom meets its top. The height of the far and the near layer is their speed up, times the height of the world, so they are back in place after one round. Review the result as pictures at the final pixel grid.

For a cabinet, add its case and miniature to `machines.py`, use `game()` in `world.py`, and give it a label colour in `main.js` and a remark in `lines.js`. The export reads title, device and warning from the game's metadata. The optional fourth argument to `game()` raises the name above artwork or a banana trail. Advance panels have a 240 × 160 screen and shoulder buttons. Their controls start 80 pixels farther right on the sheet. Keep `panels.py` and `machine.js` in sync.

## How it moves

- [body.js](../../../games/comomonos/treehouse/body.js) moves the courier in steps of 1/60 second and reads only its arguments. Keep jumps and dashes repeatable without cooldowns or pickups. Use direction, holds and nearby terrain for extra moves. `trick` lasts one step for sound and animation. Place grapple rings in `world.py` with room for a swing below them. The city track uses the same bounds as the train.
- [level.js](../../../games/comomonos/treehouse/level.js) brings a place back into the loop. Compare two places with `away` and `awayY`, never by subtracting them.
- [life.js](../../../games/comomonos/treehouse/life.js) moves and draws everything else: the troop, springs, vines, balls, birds, fish, the crab, water and mist. The view asks for each copy of the world that is in sight, so skip what is outside, and draw long things once and reuse the picture.
- [route.js](../../../games/comomonos/treehouse/route.js) tries moves with the same body as the player, even for a tap in midair. A trip favours one of three sets of moves by a few steps. `main.js` cycles the preference per destination. Test every preference with the same start. The search uses coarser positions away from landings and ladders. A ground target must be within reach after coasting to a stop. A banana counts in midair. Keep the physics and search free of time, chance and the page.
- [view.js](../../../games/comomonos/treehouse/view.js) keeps one world pixel a whole number of display pixels and slides the canvas for smooth scrolling. Other sizes only appear on the way from one zoom to the next. The stars and hills move slower than the world. At the widest zoom, smaller displays still need to pan.
- [input.js](../../../games/comomonos/treehouse/input.js) reads keys, controller, mouse and fingers. A drag, a trackpad, Shift with the arrows and the right stick look around. The wheel, two fingers, + and − and the shoulder buttons zoom. A step or a click brings the view back to the courier and keeps the zoom.
- [main.js](../../../games/comomonos/treehouse/main.js) puts everything together and chooses the picture of the courier, with squash and stretch.
- [labels.js](../../../games/comomonos/treehouse/labels.js) draws the names of the games as buttons over the canvas and keeps them apart. Clicks and drags go through them to the canvas, which asks `labels.at` first. Reserve the bounds of each visible cabinet so an edge arrow never takes its click.
- [score.js](../../../games/comomonos/treehouse/score.js) shows the bananas that are left, the clock and the popup. The clock counts steps of the world. It waits while a game is open and while the courier thinks about the way.
- [talk.js](../../../games/comomonos/treehouse/talk.js) shows one balloon at a time. It hangs below the speaker when the names and the popup leave no room above. The troop talks by itself every 10 to 18 seconds while it is in view. The courier remarks on what is close, and a click on a monkey starts a talk. Each remark has a pause before it can come again. A new character needs a letter in [letters.js](../../../games/comomonos/treehouse/letters.js).
- [sound.js](../../../games/comomonos/treehouse/sound.js) makes every sound while it plays, without files. It uses the volume of the website's player, and M mutes. Keep the steps quieter than the games.
- [machine.js](../../../games/comomonos/treehouse/machine.js) plays a game with the emulator and the saves of the [shared player](../maintain-comomonos-player/SKILL.md). The adventure runs in a frame.

## Check

| Command | Coverage |
| --- | --- |
| `node .agents/skills/maintain-comomonos-treehouse/scripts/check_level.mjs` | Plays the way between every two places without a browser, fetches every banana, and presses random keys to find walls that hold the courier and places nobody gets to. Part of the offline checks. |
| `node .agents/skills/maintain-comomonos-treehouse/scripts/check_treehouse.mjs [folder] [part...]` | Plays in real browsers. Covers the homepage link, camera and zoom, names, world seams, moves, banana hunt, talks, sounds, all eleven machines, the lake and phone layouts. The `boosts` part uses keys, a simulated controller and touch. The `flow` part checks a grapple, dash swipes and taking over an automatic trip. A folder keeps screenshots. |

Follow the [preview checks](../verify-comomonos-site/SKILL.md) as well.
