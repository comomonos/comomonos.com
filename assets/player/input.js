const keys = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
  KeyX: 'A', KeyZ: 'B', Enter: 'start', ShiftLeft: 'select', ShiftRight: 'select'
};

function controller() {
  try {
    return Array.from(navigator.getGamepads?.() || []).find(pad => pad?.connected);
  } catch {
    return null; // A host page can disable Gamepad access.
  }
}

function isXbox(pad) {
  return /x-?box|0?45e.*0?b4[ef]/i.test(pad.id);
}

function readPad(pad, advance) {
  const held = [];
  if (!pad) return held;
  // Xbox HID (including 045e:0b4e USB and 045e:0b4f Bluetooth) puts
  // View/Menu at 10/11 and the D-pad on axes 6/7. In a browser-mapped
  // layout those buttons are stick clicks and the D-pad is on 12–15.
  const rawXbox = pad.mapping !== 'standard' && isXbox(pad) &&
    pad.buttons.length >= 15 && pad.axes.length >= 8;
  const down = index => pad.buttons[index]?.pressed;
  if (down(0)) held.push('A');
  if (down(1)) held.push('B');
  if (advance && down(4)) held.push('L');
  if (advance && down(5)) held.push('R');
  if (down(rawXbox ? 10 : 8)) held.push('select');
  if (down(rawXbox ? 11 : 9)) held.push('start');
  if (pad.axes[1] < -.45 || (rawXbox ? pad.axes[7] < -.45 : down(12))) held.push('up');
  if (pad.axes[1] > .45 || (rawXbox ? pad.axes[7] > .45 : down(13))) held.push('down');
  if (pad.axes[0] < -.45 || (rawXbox ? pad.axes[6] < -.45 : down(14))) held.push('left');
  if (pad.axes[0] > .45 || (rawXbox ? pad.axes[6] > .45 : down(15))) held.push('right');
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
  function poll() {
    const next = new Set(readPad(controller(),advance));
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
  const status = root.querySelector('.pad-status');
  function report() {
    const connected = controller();
    const xbox = connected && isXbox(connected);
    root.querySelector('[data-action="select"] td:last-child').textContent = xbox ? 'View' : 'Back';
    root.querySelector('[data-action="start"] td:last-child').textContent = xbox ? 'Menu' : 'Start';
    status.textContent = connected ? 'Controller connected' : 'Press a button on your controller to connect.';
  }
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
