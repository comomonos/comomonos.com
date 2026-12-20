# Comomonos

[![A wooden treehouse lit up against the setting sun](assets/heroes/dusk.png)](https://comomonos.com/)

We make tiny games for old machines. You can play them right in your browser at **[comomonos.com](https://comomonos.com/)**.

Start with [a visit to our treehouse](https://comomonos.com/games/comomonos/). It’s a point-and-click adventure, and we’ve hidden two other games inside. Can you find both?

## Pick up a Game Boy

- [Grimfish](https://comomonos.com/#play/grimfish) starts as a quiet day of fishing. Then you land your first catch and it fights back.
- [Grimgate DX](https://comomonos.com/#play/grimgate-dx) puts you in charge of closing a rift at Halcyon Outpost. Bring plenty of ammo.
- [Gritmoon](https://comomonos.com/#play/gritmoon) is a real-time strategy game on a sandy moon. Build on rock. Things live under the sand.

Play with touch controls, a keyboard or a controller. Open **Controls** to pause the game. Choose **Keyboard** or **Controller** and press a key or button. Your input and the matching button on the Game Boy light up together. The Advance also has a top view for L and R.

The **Controller** tab shows the faceplate, top and back. If you have several controllers connected, choose which one to use. **Auto** picks a diagram using the name your browser reports. You can also choose a layout yourself.

Some rear buttons repeat another button, so that button lights up. If your browser reports a separate input, you can label it on supported back views for the current game session. Changing the diagram or its labels leaves the game controls alone.

If you have a flash cart, you can download the ROMs from the player and take them with you.

## Run the site locally

From the repository root, start a web server with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the treehouse](http://127.0.0.1:8000/) in your browser. There’s nothing to build or install.

Want to add a game? [Here’s how to package it](CONTRIBUTING.md#package-a-cartridge).
