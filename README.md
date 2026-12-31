# Comomonos

[![A wooden treehouse lit up against the setting sun](assets/heroes/dusk.png)](https://comomonos.com/)

We make tiny games for old machines. You can play them right in your browser at **[comomonos.com](https://comomonos.com/)**.

Start with [a visit to our treehouse](https://comomonos.com/games/comomonos/). It’s a point-and-click adventure, and we’ve hidden two other games inside. Can you find both?

## Explore in 3D

Start in the [treehouse](https://comomonos.com/games/comomonos/room2/#treehouse) to play our releases, or enter [Room 2](https://comomonos.com/games/comomonos/room2/) through the old PC in the basement to try our experiments. The ladder and hatch connect the two floors.

- Tap a device to play. Tap the floor to walk or drag to turn the camera. You can also move with the arrow keys or left stick and use **Enter** or the bottom face button to interact.
- Choose **Games**, press **G** or press **Start** on a controller to pick a game from either floor.
- The monkeys chat as you walk around the treehouse. Choose **Games → Visit the troop** to see them on the freight deck. Tap a monkey for a close-up, then tap the picture, walk or press **Escape** to return to the room.
- Press **L** or a shoulder button to change floors. Press **Escape** or the top face button to leave a device. The back arrow in the room returns to the website.
- The rooms start in PSX mode. Press **V** or **Select** to switch between the PlayStation look and [PC graphics on an old VGA monitor](https://comomonos.com/games/comomonos/room2/?style=pc).

The courier and the monkeys use the player's saved volume and mute settings. If your browser blocks sound, tap the room or press a key to enable it. Captions stay on either way.

## Use the website player

Press **O** to open the player menu, or choose a toolbar icon to go straight to a section. When there’s more room beside the game, the two ends of the toolbar move down their respective sides. Use the tabs at the top of the menu to switch sections. The game stays paused until you close the menu with **Escape**, a tap outside the window or **×**.

Choose the monitor icon in the toolbar to open **Display**. The Comomonos adventure starts with **Show device** and **CRT filter** off on all devices. You can turn either one on in **Display**.

On phones and tablets, the Game Boy starts with **Show device** on, follows the window’s orientation and scales to fill the available space. On laptops and desktops, the case starts hidden and **Integer scaling** is on. On touchscreens, hiding the Game Boy case brings up touch controls until you use a keyboard or connect a controller.

**Integer scaling** uses the largest whole number of display pixels per game pixel that fits, accounting for browser zoom and the device case when shown. Turn it off to fill more of the window or play when 1× won’t fit. The Game Boy **Shader** and adventure **CRT filter** turn off below 3× physical scale. They come back when there’s enough room if you left them enabled.

Choose **Display → Fullscreen** to put the browser in fullscreen. Switch it off in the same menu or use your browser’s exit shortcut. Some browsers require a click, tap or **Enter** to start fullscreen. If the browser uses **Escape** to exit fullscreen, use **O** to open the menu.

**Display** also offers rotation and Game Boy model switching when available. In the adventure, open **Picture settings** to adjust the monitor. Your browser remembers shared settings across games. **Display → Reset to defaults** restores the default layout, model, scaling and filter without affecting your audio, controls or saves.

Open **Audio** with the speaker icon to adjust the volume or mute the game. Unmuting restores the previous level. The Game Boy players also support **M** for mute. In the adventure, the slider adjusts the overall volume and leaves the in-game settings alone.

## Pick up a Game Boy

- [Grimfish](https://comomonos.com/#play/grimfish) starts as a quiet day of fishing. Then you land your first catch and it fights back.
- [Grimgate DX](https://comomonos.com/#play/grimgate-dx) puts you in charge of closing a rift at Halcyon Outpost. Bring plenty of ammo.
- [Gritmoon](https://comomonos.com/#play/gritmoon) is a real-time strategy game on a sandy moon. Build on rock. Things live under the sand.

On Game Boy Classic, Color and Advance, **Escape** also opens the menu during play. On a controller, press the **top face button** (Y on Xbox, △ on PlayStation, X on Switch) to open the menu and pause the game. Press it again to close the menu and resume play. Use the D-pad or left stick to move, the shoulder buttons to change sections and the bottom face button to choose. Left and right adjust volume and cycle through choices.

Open **Controls** to try the **Keyboard**, **Controller** or **Touch** tabs. If a device is unavailable, its tab explains why. Press a key on an external keyboard or a button on a connected controller to help the browser detect it. Choose **Test buttons** to try controller inputs without navigating the menu. Press the top face button or **Escape** to finish the test and stay in Controls. Your input and the matching button on the Game Boy light up together. The Advance also has a top view for L and R.

In **Controls → Touch**, turn on **Always show touch controls when device is hidden** to keep the on-screen buttons available even with a keyboard or controller connected.

The **Controller** tab shows the faceplate, top and back. If you have several controllers connected, use the arrows above **Layout** to choose which one to play with. Use the **Layout** arrows to change the diagram. **Auto** picks a diagram using the name your browser reports.

Some rear buttons repeat another button, so that button lights up. If your browser reports a separate input, you can label it on supported back views. The player remembers your diagram and labels for that controller across games. Changing the diagram or its labels leaves the game controls alone.

### Save your place

On Game Boy Classic, Color and Advance, choose **Pause** or press **P** to pause the game. The disk icon next to Pause opens **Save states**. Choose **New save** to capture the current moment. Each save has a preview and a timestamp. Choose **Load** to return to it, or open **…** to rename, replace, export or delete it.

When you reopen a game, the player loads your latest manual save or autosave for that version and pauses. Choose **Resume** to keep playing or **Restart** to start from the beginning. You can still load older saves from **Save states**.

**Autosave** starts after your first game input or when you load a save. It updates a separate slot every 30 seconds of play, when you pause and when you leave. Choose **Keep copy** to keep an autosave as a manual save. The autosave switch applies to all Game Boy games. Each game keeps its own saves.

States stay in this browser, separate from the game's own saves. Use **Export** to back up a `.comosave` file before clearing browser data or switching devices. **Import** adds a new save. States require the same game and ROM version. After an update, you can still export or delete older states.

If you have a flash cart, you can download the ROMs from the player and take them with you.

## Run the site locally

From the repository root, start a web server with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the treehouse](http://127.0.0.1:8000/) in your browser. There’s nothing to build or install.

Want to add a game? [Here’s how to package it](CONTRIBUTING.md#package-a-cartridge).
