# Comomonos

[![A wooden treehouse lit up against the setting sun](assets/heroes/dusk.png)](https://comomonos.com/)

We make tiny games for old machines. You can play them right in your browser at **[comomonos.com](https://comomonos.com/)**.

Start with [a visit to our treehouse](https://comomonos.com/games/comomonos/). It’s a point-and-click adventure, and we’ve hidden two other games inside. Can you find both?

Choose the monitor icon in the toolbar to open **Display**. Turn off **Show device** to give the game more space. On touchscreens, hiding the Game Boy case brings up touch controls until you use a keyboard or connect a controller.

**Integer scaling** uses the largest whole number of display pixels per game pixel that fits, accounting for browser zoom and the device case when shown. Turn it off to fill more of the window or play when 1× won’t fit. On Game Boy, **Shader** toggles the pixel grid and shading while keeping the selected palette. Both settings start on and your browser remembers your choices.

The **Display** menu also offers rotation and Game Boy model switching when available. In the adventure, use it to enter fullscreen, toggle the CRT filter or open **Picture settings** to adjust the monitor.

Open **Audio** with the speaker icon to adjust the volume or mute the game. Unmuting restores the previous level. The Game Boy players also support **M** for mute. In the adventure, the slider adjusts the overall volume and leaves the in-game settings alone.

## Pick up a Game Boy

- [Grimfish](https://comomonos.com/#play/grimfish) starts as a quiet day of fishing. Then you land your first catch and it fights back.
- [Grimgate DX](https://comomonos.com/#play/grimgate-dx) puts you in charge of closing a rift at Halcyon Outpost. Bring plenty of ammo.
- [Gritmoon](https://comomonos.com/#play/gritmoon) is a real-time strategy game on a sandy moon. Build on rock. Things live under the sand.

Open **Controls** to pause the game and try the **Keyboard**, **Controller** or **Touch** tabs. Your input and the matching button on the Game Boy light up together. The Advance also has a top view for L and R.

In **Controls → Touch**, turn on **Always show touch controls when device is hidden** to keep the on-screen buttons available even with a keyboard or controller connected.

The **Controller** tab shows the faceplate, top and back. Use the left and right arrows to cycle through layouts or connected controllers. **Auto** picks a diagram using the name your browser reports.

Some rear buttons repeat another button, so that button lights up. If your browser reports a separate input, you can label it on supported back views for the current game session. Changing the diagram or its labels leaves the game controls alone.

If you have a flash cart, you can download the ROMs from the player and take them with you.

## Run the site locally

From the repository root, start a web server with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the treehouse](http://127.0.0.1:8000/) in your browser. There’s nothing to build or install.

Want to add a game? [Here’s how to package it](CONTRIBUTING.md#package-a-cartridge).
