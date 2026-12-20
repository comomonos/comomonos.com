import { crt } from './crt.js';
import { audioControls } from '/assets/player/audio.js';
import { dismissOutside } from '/assets/player/panels.js';
import { screenScale } from '/assets/player/scale.js';

const find = selector => document.querySelector(selector);
const player = find('#player');
const monitor = find('.monitor');
const stage = find('#stage');
const screen = find('#screen');
const frame = find('iframe');
const output = find('#output');
const showDisplay = find('#show-display');
const display = find('#display');
const audioPanel = find('#audio');
const picture = find('#picture-settings');
const crtFilter = find('#crt-filter');
const panel = find('#settings');
const power = find('#power');
const sliders = [...panel.querySelectorAll('input')];
const buttons = [...panel.querySelectorAll('[data-preset]')];
const presets = {
  monitor: {lines:32, mask:18, glow:24, vignette:22, curve:55},
  tv:      {lines:42, mask:28, glow:80, vignette:52, curve:90},
  arcade:  {lines:64, mask:58, glow:46, vignette:32, curve:72}
};
const key = 'player/comomonos/crt';
let saved;
try { saved = JSON.parse(localStorage.getItem(key)); } catch { /* Storage is optional. */ }
const settings = {enabled:saved?.enabled !== false, ...presets.monitor};
for (const {id} of sliders) {
  if (Number.isFinite(saved?.[id])) settings[id] = Math.max(0, Math.min(100, saved[id]));
}

function update(changes) {
  Object.assign(settings,changes);
  if (changes) {
    try { localStorage.setItem(key,JSON.stringify(settings)); } catch { /* Private browsing. */ }
  }
  crtFilter.disabled = !filter;
  crtFilter.setAttribute('aria-checked',settings.enabled && !!filter);
  power.setAttribute('aria-checked',settings.enabled);
  power.textContent = settings.enabled ? 'On' : 'Off';
  for (const slider of sliders) {
    slider.value = settings[slider.id];
    slider.style.setProperty('--value',slider.value + '%');
    slider.setAttribute('aria-valuetext',slider.value + '%');
    slider.previousElementSibling.textContent = slider.value + '%';
  }
  for (const button of buttons) {
    const preset = presets[button.dataset.preset];
    button.setAttribute('aria-pressed',sliders.every(({id}) => settings[id] === preset[id]));
  }
  filter?.tune(settings);
}

// The Display dialog and the bezel keys open the same on-screen controls.
const menu = find('#menu');
const keys = find('.keys');
const reset = find('#reset');
const overlay = find('.overlay');
const modes = find('.presets');
const rows = [power,modes,...sliders,reset];
let selected = sliders[0];
let returnTo = showDisplay;
function select(row) {
  selected = row;
  for (const item of rows) {
    const target = sliders.includes(item) ? item.parentElement : item;
    target.classList.toggle('selected',item === row);
  }
}
function showSettings(show,trigger = showDisplay) {
  if (show) returnTo = trigger;
  overlay.hidden = !show;
  stage.inert = show;
  menu.setAttribute('aria-expanded',show);
  if (!show) return returnTo.focus({preventScroll:true});
  if (power.hidden) return find('#close').focus();
  select(selected);
  if (trigger === showDisplay) {
    const first = selected === modes ? modes.querySelector('[aria-pressed=true]') || buttons[0] : selected;
    first.focus({preventScroll:true});
  }
}
menu.onclick = () => showSettings(overlay.hidden,menu);
function openPanel(dialog) {
  if (!overlay.hidden) showSettings(false);
  dialog.showModal();
  dialog.querySelector('.panel-body').scrollTo(0,0);
  syncPlayback();
}
showDisplay.onclick = () => openPanel(display);
find('#show-audio').onclick = () => openPanel(audioPanel);
dismissOutside(display);
dismissOutside(audioPanel);
audioPanel.onclose = display.onclose = syncPlayback;
picture.onclick = () => {
  display.close();
  showSettings(true);
};
find('#close').onclick = () => showSettings(false);
player.addEventListener('click',event => {
  if (!overlay.hidden && !panel.contains(event.target) && !keys.contains(event.target)) showSettings(false);
},{capture:true});
panel.onfocusin = event => {
  const row = buttons.includes(event.target) ? modes : event.target;
  if (rows.includes(row)) select(row);
};
crtFilter.onclick = power.onclick = () => update({enabled:!settings.enabled});
for (const button of buttons) {
  button.onclick = () => update({...presets[button.dataset.preset],enabled:true});
}
for (const slider of sliders) {
  slider.oninput = () => update({[slider.id]:slider.valueAsNumber,enabled:true});
}
reset.onclick = () => update({...presets.monitor,enabled:true});

function move(delta) {
  select(rows[(rows.indexOf(selected) + delta + rows.length) % rows.length]);
}
function adjust(delta) {
  if (sliders.includes(selected)) {
    const value = Math.max(0,Math.min(100,settings[selected.id] + delta*5));
    update({[selected.id]:value,enabled:true});
  } else if (selected === modes) {
    const index = buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true');
    const next = index < 0 ? (delta > 0 ? 0 : buttons.length-1) : (index + buttons.length + delta) % buttons.length;
    buttons[next].click();
    if (modes.contains(document.activeElement)) buttons[next].focus();
  } else {
    selected.click();
  }
}
for (const button of keys.querySelectorAll('[data-move],[data-adjust]')) {
  button.onclick = () => {
    if (overlay.hidden) showSettings(true,menu);
    if (!power.hidden) {
      if (button.dataset.move) move(Number(button.dataset.move));
      else adjust(Number(button.dataset.adjust));
    }
  };
}
document.addEventListener('keydown',event => {
  if (overlay.hidden || event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key === 'Escape') return showSettings(false);
  if (power.hidden) return;
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    move(event.key === 'ArrowUp' ? -1 : 1);
    const target = selected === modes ? modes.querySelector('[aria-pressed=true]') || buttons[0] : selected;
    target.focus({preventScroll:true});
  } else if (['+','-','ArrowRight','ArrowLeft'].includes(event.key)) {
    if (sliders.includes(event.target) && event.key.startsWith('Arrow')) return;
    adjust(['+','ArrowRight'].includes(event.key) ? 1 : -1);
  } else return;
  event.preventDefault();
});

const sound = audioControls(player,'player/comomonos/audio');
const standby = find('#standby');
const wake = find('#wake');
let resumeAudio = false;
let pausedByMonitor = false;
let fits = true;
const suspended = () => !fits || !wake.hidden || display.open || audioPanel.open;
function syncPlayback() {
  const runtime = frame.contentWindow.Module;
  const audio = runtime?.SDL3?.audioContext;
  picture.disabled = !fits || !wake.hidden;
  if (suspended()) {
    if (audio?.state === 'running') {
      resumeAudio = true;
      audio.suspend();
    }
  } else {
    if (pausedByMonitor) {
      pausedByMonitor = false;
      runtime.resumeMainLoop();
    }
    if (resumeAudio) {
      resumeAudio = false;
      audio.resume();
    }
  }
}
function toggleMonitor() {
  const off = player.classList.toggle('off');
  if (!overlay.hidden) showSettings(false);
  wake.hidden = !off;
  syncPlayback();
  stage.inert = off;
  keys.inert = off;
  standby.title = off ? 'Turn monitor on' : 'Turn monitor off';
  standby.setAttribute('aria-label',standby.title);
}
standby.onclick = wake.onclick = toggleMonitor;

const fullscreen = find('#fullscreen');
let hiddenBeforeFullscreen;
function expanded(value) {
  if (value) hiddenBeforeFullscreen = screenSize.hidden();
  screenSize.setHidden(value || hiddenBeforeFullscreen);
  player.classList.toggle('expanded',value);
  layout();
  fullscreen.querySelector('span').textContent = value ? 'Exit fullscreen' : 'Enter fullscreen';
}
fullscreen.onclick = async () => {
  display.close();
  if (!wake.hidden) toggleMonitor();
  if (document.fullscreenElement) return document.exitFullscreen();
  if (document.fullscreenEnabled && !player.classList.contains('expanded')) {
    try { return await player.requestFullscreen(); } catch { /* Maximize in this tab. */ }
  }
  expanded(!player.classList.contains('expanded'));
};
document.addEventListener('fullscreenchange', () => expanded(document.fullscreenElement === player));

fetch('metadata.json').then(response => response.json()).then(({itch}) => {
  if (!itch) return;
  const link = find('#game-itch');
  link.href = itch;
  link.hidden = false;
}).catch(() => { /* An offline listing must not prevent play. */ });

let filter;
function useOriginal(event) {
  event?.preventDefault();
  filter = null;
  output.hidden = true;
  screen.classList.remove('filtered');
  find('#unavailable').hidden = false;
  find('#tuning').hidden = power.hidden = true;
  update();
}
function setup() {
  filter = crt(output);
  if (!filter) return useOriginal();
  find('#unavailable').hidden = true;
  find('#tuning').hidden = power.hidden = false;
  layout();
  update();
}
output.addEventListener('webglcontextlost',useOriginal);
output.addEventListener('webglcontextrestored',setup);
update();

// The original SDL export sizes itself to its window and letterboxes to an
// integer scale. Give it a 320 × 200 window, isolated from the toolbar's keys.
// SDL receives coordinates inside the iframe, before its CSS transform.
let source, lastWidth, lastHeight, area;
const screenSize = screenScale(320,200,layout,'player/comomonos');
find('#toggle-device').addEventListener('click',() => {
  if (!wake.hidden) toggleMonitor();
});
function layout() {
  // Zooming out on a 1x monitor can make the backing buffer smaller than
  // the game. Keep at least one device pixel per native pixel.
  const ratio = Math.min(1,devicePixelRatio);
  frame.width = Math.ceil(320 / ratio);
  frame.height = Math.ceil(200 / ratio);
  const size = screenSize.fit(monitor);
  if (fits !== size.fits) {
    fits = size.fits;
    if (!fits && !overlay.hidden) showSettings(false);
    syncPlayback();
  }
  const {width,height} = size;
  screen.style.width = width + 'px';
  screen.style.height = height + 'px';
  if (!source) {
    frame.style.transform = 'scale(' + width/frame.width + ',' + height/frame.height + ')';
    return;
  }
  lastWidth = source.width;
  lastHeight = source.height;
  const scale = Math.max(1,Math.floor(Math.min(lastWidth/320,lastHeight/200)));
  const x = Math.floor((lastWidth - 320 * scale) / 2);
  const y = Math.floor((lastHeight - 200 * scale) / 2);
  const dx = frame.width / lastWidth, dy = frame.height / lastHeight;
  area = {cx:(x + 160*scale)*dx, cy:(y + 100*scale)*dy, rx:160*scale*dx, ry:100*scale*dy};
  const sx = width / (320 * scale), sy = height / (200 * scale);
  frame.style.transform = 'translate(' + (-x*sx) + 'px,' + (-y*sy) + 'px) scale(' +
    sx*lastWidth/frame.width + ',' + sy*lastHeight/frame.height + ')';
  output.width = Math.round(width * devicePixelRatio);
  output.height = Math.round(height * devicePixelRatio);
  filter?.resize(source,scale,x,y);
}
new ResizeObserver(layout).observe(player);
layout();

frame.addEventListener('load', () => {
  const runtime = frame.contentWindow;
  if (!runtime.MainLoop) return;
  // SDL creates its own output after startup and can reopen it. Route each
  // new playback node through the site volume once, leaving the export intact.
  let playback;
  function connectAudio() {
    const node = runtime.Module.SDL3?.audio_playback?.scriptProcessorNode;
    if (!node || node === playback) return;
    const output = sound.connect(node.context);
    node.disconnect();
    node.connect(output);
    playback = node;
  }
  connectAudio();
  function mapPointer(event) {
    if (!output.hidden && area && document.fullscreenElement !== frame && event.target === source) {
      filter?.mapPointer(event,area);
    }
  }
  for (const type of ['pointerenter','pointermove','pointerdown','pointerup','mousemove']) {
    runtime.addEventListener(type,mapPointer,true);
  }
  // Asyncify can temporarily own the loop while the game waits. Pause at
  // the next frame boundary so its pending wake-up cannot undo standby.
  runtime.MainLoop.preMainLoop.push(() => {
    if (suspended()) {
      runtime.Module.pauseMainLoop();
      pausedByMonitor = true;
      return false;
    }
  });
  // SDL presents to a non-preserved WebGL buffer. Sample it in the same
  // frame, before the browser clears it, without a second animation loop.
  runtime.MainLoop.postMainLoop.push(() => {
    connectAudio();
    if (document.fullscreenElement === frame) return; // Native SDL fullscreen
    if (source !== runtime.Module.canvas) {
      source = runtime.Module.canvas;
      standby.disabled = false;
      setup();
    }
    if (source.width !== lastWidth || source.height !== lastHeight) layout();
    const enabled = !!filter && settings.enabled;
    if (enabled === output.hidden) {
      output.hidden = !enabled;
      screen.classList.toggle('filtered',enabled);
    }
    if (enabled) filter.draw(source);
  });
});
frame.src = 'runtime.html';
