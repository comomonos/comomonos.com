import { setupDiagrams } from './controls.js';

const keys = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
  KeyX: 'A', KeyZ: 'B', Enter: 'start', ShiftLeft: 'select', ShiftRight: 'select'
};

function controllers() {
  try {
    return navigator.getGamepads?.() || null;
  } catch {
    return null; // A host page can disable Gamepad access.
  }
}

function controllerName(pad) {
  return pad.id.replace(/\s*\((?:STANDARD GAMEPAD|Vendor:).*$/i,'') || 'Controller';
}

function isXbox(pad) {
  return /x-?box|0?45e.*0?b4[ef]/i.test(pad.id);
}

// Physical button order from the Gamepad API and the unconverted Xbox HID
// layout. The latter reports triggers and the D-pad on axes instead.
const standardButtons = ['A','B','west','north','L','R','LT','RT','select','start','LS','RS','up','down','left','right','home'];
const xboxButtons = ['A','B',null,'west','north',null,'L','R',null,null,'select','start','home','LS','RS'];
const handheld = new Set(['A','B','select','start','up','down','left','right']);

function readPad(pad, advance, diagram = false) {
  const held = [];
  if (!pad) return held;
  const rawXbox = pad.mapping !== 'standard' && isXbox(pad) &&
    pad.buttons.length >= 15 && pad.axes.length >= 8;
  const buttons = rawXbox ? xboxButtons : standardButtons;
  for (let i = 0; i < pad.buttons.length; i++) {
    if (!pad.buttons[i]?.pressed) continue;
    const name = buttons[i];
    if (diagram) held.push(name || 'extra-' + i);
    else if (handheld.has(name) || (advance && (name === 'L' || name === 'R'))) held.push(name);
  }
  // Only the diagram distinguishes left stick movement from the D-pad.
  function directions(x, y, prefix) {
    if (y < -.45) held.push(prefix + 'up');
    if (y > .45) held.push(prefix + 'down');
    if (x < -.45) held.push(prefix + 'left');
    if (x > .45) held.push(prefix + 'right');
  }
  directions(pad.axes[0],pad.axes[1],diagram ? 'stick-' : '');
  if (rawXbox) directions(pad.axes[6],pad.axes[7],'');
  if (diagram) {
    directions(pad.axes[2],pad.axes[3],'right-stick-');
    if (rawXbox && pad.axes[5] > 0) held.push('LT');
    if (rawXbox && pad.axes[4] > 0) held.push('RT');
  }
  return held;
}

function direction(pad, event) {
  const r = pad.getBoundingClientRect();
  const x = (event.clientX - r.left) / r.width - .5;
  const y = (event.clientY - r.top) / r.height - .5;
  const result = [];
  if (Math.abs(x) > Math.max(.075, .52 * Math.abs(y))) result.push(x < 0 ? 'left' : 'right');
  if (Math.abs(y) > Math.max(.075, .52 * Math.abs(x))) result.push(y < 0 ? 'up' : 'down');
  return result;
}

export function inputs(root, signal, playing, change) {
  const advance = root.dataset.device === 'advance';
  const bindings = advance ? {...keys,KeyQ:'L',KeyE:'R',Space:'A'} : keys;
  const controls = root.querySelector('#controls');
  let controllerIndex;
  const preview = setupDiagrams(controls, bindings, signal, () => readPad(selectedController(),advance,true));
  const pad = root.querySelector('.pad');
  const buttons = root.querySelectorAll('[data-key]');
  const screen = root.querySelector('.lcd');
  const sources = new Map();
  const taps = new Map();
  let active = new Set();

  // A separate source per finger/key lets two thumbs press A and move
  // together. Latch fast taps through at least one emulated frame.
  function press(id, names) {
    sources.set(id, names);
    for (const name of names) taps.set(name, performance.now() + 55);
    // Move the keys immediately, even between emulator frames.
    poll();
  }
  function apply(next) {
    if (active.size === next.size && [...active].every(key => next.has(key))) return;
    for (const button of buttons) button.classList.toggle('held', next.has(button.dataset.key));
    const x = Number(next.has('right')) - Number(next.has('left'));
    const y = Number(next.has('down')) - Number(next.has('up'));
    pad.style.setProperty('--x', x);
    pad.style.setProperty('--y', y);
    pad.classList.toggle('tilted', !!(x || y));
    change(next, active);
    active = next;
  }
  function release() {
    gestures.clear();
    taps.clear();
    sources.clear();
    apply(new Set());
  }
  function selectedController() {
    const pads = controllers();
    const selected = pads?.[controllerIndex];
    return selected?.connected ? selected : pads?.find(pad => pad?.connected);
  }
  function poll() {
    const next = new Set(readPad(selectedController(),advance));
    // At higher display refresh rates a quick menu tap can fall between
    // two cartridge frames. Give it the same minimum duration as a key.
    for (const key of next) {
      if ((key === 'select' || key === 'start') && !active.has(key)) taps.set(key, performance.now()+55);
    }
    for (const names of sources.values()) for (const name of names) next.add(name);
    for (const [name, until] of taps) {
      if (until >= performance.now() || !active.has(name)) next.add(name);
      if (until < performance.now()) taps.delete(name);
    }
    apply(next);
  }
  const status = controls.querySelector('.pad-status span');
  const choice = controls.querySelector('#pad-choice');
  function report() {
    // Gamepad slots can have holes. Keep the chosen slot until it disconnects.
    const slots = controllers();
    const pads = Array.from(slots || []).filter(pad => pad?.connected);
    const active = pads.find(pad => pad.index === controllerIndex) || pads[0];
    controllerIndex = active?.index;
    choice.hidden = pads.length < 2;
    choice.replaceChildren(...pads.map(pad => new Option(`${pad.index+1} · ${controllerName(pad)}`,pad.index)));
    if (active) choice.value = active.index;
    preview(active);
    if (!slots) status.textContent = 'Controller access is unavailable in this browser.';
    else if (!active) status.textContent = 'Press a button on your controller to connect.';
    else status.textContent = choice.hidden ? 'Connected · ' + controllerName(active) : 'Only the selected controller is active.';
  }
  choice.addEventListener('change', () => {
    controllerIndex = Number(choice.value);
    report();
  }, {signal});
  window.addEventListener('gamepadconnected', report, {signal});
  window.addEventListener('gamepaddisconnected', report, {signal});
  report();

  root.addEventListener('keydown', event => {
    const name = bindings[event.code];
    if (!name || !playing() || event.ctrlKey || event.altKey || event.metaKey) return;
    if ((event.code === 'Enter' || event.code === 'Space') && event.target.closest('button,a')) return;
    event.preventDefault();
    if (!event.repeat) press(event.code, [name]);
  }, {signal});
  window.addEventListener('keyup', event => sources.delete(event.code), {signal});
  window.addEventListener('blur', release, {signal});
  const device = root.querySelector('.housing');
  const gestures = new Map();
  device.addEventListener('contextmenu', event => event.preventDefault(), {signal});
  device.addEventListener('pointerdown', event => {
    if (!playing()) return;
    const target = event.target.closest('.pad,.lcd,[data-key]');
    if (!target) return;
    event.preventDefault();
    screen.focus({preventScroll:true});
    const id = event.pointerId;
    if (pad.contains(target)) {
      pad.setPointerCapture(id);
      press(id, direction(pad,event));
    } else if (target === screen) {
      screen.setPointerCapture(id);
      gestures.set(id,{x:event.clientX, y:event.clientY, key:event.button === 2 ? 'B' : 'A'});
    } else {
      target.setPointerCapture(id);
      press(id, [target.dataset.key]);
    }
  }, {signal});
  screen.addEventListener('pointermove', event => {
    const start = gestures.get(event.pointerId);
    if (!start || !playing()) return;
    const x = event.clientX - start.x, y = event.clientY - start.y;
    if (Math.hypot(x,y) < 10) {
      sources.delete(event.pointerId);
      return;
    }
    start.key = null;
    const directions = [];
    if (Math.abs(x) > .52 * Math.abs(y)) directions.push(x < 0 ? 'left' : 'right');
    if (Math.abs(y) > .52 * Math.abs(x)) directions.push(y < 0 ? 'up' : 'down');
    sources.set(event.pointerId,directions);
  }, {signal});
  pad.addEventListener('pointermove', event => {
    if (playing() && pad.hasPointerCapture(event.pointerId)) {
      sources.set(event.pointerId, direction(pad,event));
    }
  }, {signal});
  for (const name of ['pointerup','pointercancel','lostpointercapture']) {
    device.addEventListener(name, event => {
      const key = gestures.get(event.pointerId)?.key;
      if (key && name === 'pointerup' && playing()) taps.set(key,performance.now()+70);
      gestures.delete(event.pointerId);
      sources.delete(event.pointerId);
    }, {signal});
  }
  // Keyboard and assistive activation of the physical buttons.
  device.addEventListener('click', event => {
    const key = event.target.dataset.key;
    if (event.detail === 0 && key && playing()) taps.set(key, performance.now()+80);
  }, {signal});
  return {poll, release, report};
}
