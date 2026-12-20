---
name: capture-comomonos
description: Capture screenshots or create shareable Signal MP4 videos of any requested game, page, interaction, general site tour or recent changes on comomonos.com.
---

# Capture the site

Use the user's subject and audience to choose shots. For a specific request, demonstrate that action from start to result. For a general or all-features tour, inventory the current galleries, hardware, player sections and adventure, then group them into readable sequences. For recent changes, inspect the requested Git range and working diff. Show the visible effects of those changes. Avoid guessing what "latest" means if multiple releases would produce materially different stories.

## Record

Run from the root with a recent Node, Python 3 and Chrome or Chromium. Set `CHROME` if needed. The [capture script](scripts/capture.mjs) shares the [isolated browser](../verify-comomonos-site/scripts/browser.mjs) with site verification. It starts its own loopback server and uses a disposable profile. No personal saves or connected gamepads are needed.

For a short general introduction, use the [example tour](scripts/tour.json). Copy and adapt it in a temporary directory for other subjects. Choose a new output path outside the repository. MP4 needs FFmpeg with libx264 and drawtext for captions.

```sh
capture=.agents/skills/capture-comomonos/scripts
node "$capture/capture.mjs" "$capture/tour.json" /tmp/comomonos-tour.mp4
```

For a screenshot, save a plan such as the following in a temporary JSON file and use a `.png` destination. The last scene supplies the still. PNGs need no FFmpeg.

```json
{
  "width": 1280, "height": 800, "scale": 1, "touch": false,
  "scenes": [
    {"path": "/#play/gutshift", "ready": ".lcd:not(.starting) canvas", "delay": 900},
    {"click": ["#show-controls", "#keyboard-tab"]}
  ]
}
```

- Set the CSS viewport and integer pixel ratio once. Use even output dimensions for MP4. Match the user's orientation. Preserve native framing and keep game pixels crisp.
- Each scene continues the previous session. Optional steps run in order. `path` navigates locally, `scroll` aligns a selector, `click` activates selectors in sequence, `ready` waits for a visible element, `key` presses key codes, `delay` waits in milliseconds and `hold` keeps key codes down through the shot. Use arrays for click, key and hold. Use separate scenes for steps the viewer should see. Set `seconds` per shot and keep `caption` short. Captions sit below the site.
- For bespoke demonstrations that need gestures, camera cuts or timing beyond the example, use the same browser helper from a temporary script. Record actual behavior. Keep the shot plan and intermediates outside the repository.
- The MP4 uses H.264, 30 fps, yuv420p and fast start. The browser recorder captures pictures. For sound, set a top-level `audio` path relative to the plan to use a synchronized recording or an original or authorized soundtrack. It is encoded as AAC. Otherwise the clip is silent.

## Review and deliver

Inspect frames from each scene, including transitions, text fit, the final frame and any loading screens. Verify playback speed, duration, audio when requested and file size with ffprobe. Re-record unclear shots. Deliver a clickable link to the finished file and note any limitations. Sharing on Signal is a separate action requiring explicit authorization. Captures are optional and never a prerequisite for a push.
