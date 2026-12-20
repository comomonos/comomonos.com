import { layouts, detectLayout, drawController } from './controller.js';
import { setupDeviceMap } from './device-map.js';

// The keycap positions and the leaders in #controls share a 32-unit key pitch.
// Only local key legends go into this drawing. Device names use textContent.
function drawKeyboard(root, bindings) {
  const caps = [];
  const labels = new Map();
  function key(x, y, width, label, code) {
    const bound = bindings[code] || code === 'KeyP' || code === 'KeyM';
    const arrow = ['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(code);
    if (arrow >= 0) labels.set(code,code.slice(5) + ' arrow');
    else if (label === 'SHIFT') labels.set(code,code.slice(5) + ' Shift');
    else labels.set(code,label);
    const legend = arrow < 0
      ? `<text y="7">${label}</text>`
      : `<path transform="rotate(${90*arrow})" d="M-2 8V-2H-7L0-10 7-2H2V8Z"/>`;
    caps.push(`<g data-input="${code}" transform="translate(${x} ${y})" class="${bound ? 'bound' : 'spare'}">
      <rect x="${2-width/2}" y="-14" width="${width-4}" height="28"/>${legend}</g>`);
  }
  function row(y, items) {
    let x = 10;
    for (const [label, units = 1, code = 'Key'+label] of items) {
      const width = 32 * units;
      key(x + width/2,y,width,label,code);
      x += width;
    }
  }
  row(59, [['TAB',1.5,'Tab'], ...'QWERTYUIOP', ['[',1,'BracketLeft'], [']',1,'BracketRight'], ['\\',1.5,'Backslash']]);
  row(93, [['CAPS',1.75,'CapsLock'], ...'ASDFGHJKL', [';',1,'Semicolon'], ["'",1,'Quote'], ['ENTER',2.25,'Enter']]);
  row(127, [['SHIFT',2.25,'ShiftLeft'], ...'ZXCVBNM', [',',1,'Comma'], ['.',1,'Period'], ['/',1,'Slash'], ['SHIFT',2.75,'ShiftRight']]);
  key(222,162,112,'SPACE','Space');
  key(570,93,32,'','ArrowUp');
  key(538,127,32,'','ArrowLeft');
  key(570,127,32,'','ArrowDown');
  key(602,127,32,'','ArrowRight');
  root.querySelector('.keyboard-map .keys').innerHTML = caps.join('');
  return labels;
}

function setupTabs(root, signal) {
  const tabs = Array.from(root.querySelectorAll('[role="tab"]'));
  const panels = tabs.map(tab => root.querySelector('#' + tab.getAttribute('aria-controls')));
  const body = root.querySelector('.panel-body');
  function select(index) {
    tabs.forEach((tab,i) => {
      tab.setAttribute('aria-selected',i === index);
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    body.scrollTop = 0;
  }
  tabs.forEach((tab,i) => {
    tab.addEventListener('click', event => {
      select(i);
      // Leave arrow keys free for testing after a pointer selection.
      if (event.detail) root.querySelector('#controls-title').focus({preventScroll:true});
    }, {signal});
    tab.addEventListener('keydown', event => {
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      const {key} = event;
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(key)) return;
      event.preventDefault();
      const next = key === 'Home' ? 0 : key === 'End' ? 1 : 1-i;
      select(next);
      tabs[next].focus();
    }, {signal});
  });
  select(0);
  return tabs;
}

// Keep preview input separate from the paused emulator. A short tap should
// remain visible long enough to follow the line from the key to its action.
export function setupDiagrams(root, bindings, signal, readController) {
  const minPressMs = 220;
  const [keyboardTab,controllerTab] = setupTabs(root,signal);
  const showActions = setupDeviceMap(root);
  const labels = drawKeyboard(root,bindings);
  const readout = root.querySelector('#pressed-keys');
  const padReadout = root.querySelector('#pressed-buttons');
  const picker = root.querySelector('#pad-layout');
  const overrides = new Map();
  const extraInputs = root.querySelector('.extra-inputs');
  const rearLabels = new Map();
  let rear = new Map();
  picker.replaceChildren(new Option('Auto','auto'), ...Object.entries(layouts).map(
    ([model, layout]) => new Option(layout.title,model)));
  let model, slot, markers = [], leftStick, rightStick;
  const keys = new Set();
  const shown = new Map();
  let frame, controllerIndex, padLabels = {};

  function tilt(stick, prefix) {
    const x = Number(shown.has(prefix + 'right')) - Number(shown.has(prefix + 'left'));
    const y = Number(shown.has(prefix + 'down')) - Number(shown.has(prefix + 'up'));
    stick.style.translate = `${6*x}px ${6*y}px`;
  }
  // Extra button numbers aren't standardized. Only offer a diagram label
  // when the browser actually supplies an independent input for this slot.
  function showExtra(code,layout = model) {
    const label = document.createElement('label');
    const select = document.createElement('select');
    select.name = code;
    select.add(new Option('Unlabelled',''));
    for (const name of layouts[layout].rear) select.add(new Option(name,name));
    select.value = rear.get(code);
    label.append('Show ' + code.replace('extra-','button ') + ' as ',select);
    extraInputs.append(label);
  }
  extraInputs.addEventListener('change', event => {
    const {name,value} = event.target;
    for (const other of extraInputs.querySelectorAll('select')) {
      if (value && other.name !== name && other.value === value) {
        rear.set(other.name,'');
        other.value = '';
      }
    }
    rear.set(name,value);
    paint();
  }, {signal});
  function paint() {
    if (!model) return;
    const keyboard = [], pad = [];
    const active = new Set();
    const actions = new Set();
    for (const code of shown.keys()) {
      if (layouts[model].rear && code.startsWith('extra-') && !padLabels[code] && !rear.has(code)) {
        rear.set(code,'');
        showExtra(code);
      }
      const input = rear.get(code) || code;
      active.add(input);
      actions.add(bindings[code] || code.replace(/^stick-/, ''));
      if (labels.has(code)) keyboard.push(labels.get(code));
      else pad.push(padLabels[code] || input.replace('extra-','Button '));
    }
    showActions(actions);
    if (readout.textContent !== keyboard.join(' + ')) readout.textContent = keyboard.join(' + ');
    if (padReadout.textContent !== pad.join(' + ')) padReadout.textContent = pad.join(' + ');
    keyboardTab.classList.toggle('receiving',keyboard.length > 0);
    controllerTab.classList.toggle('receiving',pad.length > 0);
    for (const [node, inputs] of markers) {
      node.classList.toggle('lit',inputs.some(input => active.has(input)));
    }
    tilt(leftStick,'stick-');
    tilt(rightStick,'right-stick-');
  }
  function schedule() {
    if (!frame && root.open && (controllerIndex !== undefined || shown.size > keys.size)) {
      frame = requestAnimationFrame(update);
    }
  }
  function update(now) {
    frame = null;
    if (!root.open) return;
    const pad = controllerIndex === undefined ? [] : readController();
    let changed = false;
    for (const input of pad) {
      if (shown.has(input)) continue;
      shown.set(input,now + minPressMs);
      changed = true;
    }
    for (const [input,until] of shown) {
      if (keys.has(input) || pad.includes(input) || now < until) continue;
      shown.delete(input);
      changed = true;
    }
    if (changed) paint();
    schedule();
  }
  function clear() {
    cancelAnimationFrame(frame);
    frame = null;
    keys.clear();
    shown.clear();
    paint();
  }
  root.addEventListener('keydown', event => {
    const code = event.code;
    if (event.defaultPrevented || !labels.has(code) || event.ctrlKey || event.altKey || event.metaKey) return;
    const activate = (code === 'Enter' || code === 'Space') && event.target.closest('button,a');
    if (!activate && !event.target.closest('select') && (bindings[code] || code === 'Space')) event.preventDefault();
    if (event.repeat) return;
    // Two quick successive taps should only look like a chord if they overlap.
    for (const input of shown.keys()) {
      if (labels.has(input) && !keys.has(input)) shown.delete(input);
    }
    keys.add(code);
    shown.set(code,performance.now() + minPressMs);
    paint();
  }, {signal});
  window.addEventListener('keyup', event => {
    if (keys.delete(event.code)) schedule();
  }, {signal});
  root.addEventListener('close',clear,{signal});
  window.addEventListener('blur',clear,{signal});
  window.addEventListener('focus',schedule,{signal});
  signal.addEventListener('abort',clear,{once:true});
  function showLayout() {
    const next = picker.value === 'auto' ? picker.dataset.detected : picker.value;
    const key = slot + ':' + next;
    if (!rearLabels.has(key)) rearLabels.set(key,new Map());
    const nextRear = rearLabels.get(key);
    if (rear !== nextRear) {
      rear = nextRear;
      extraInputs.replaceChildren();
      for (const code of rear.keys()) showExtra(code,next);
    }
    if (model === next) return;
    model = next;
    padLabels = drawController(root,model);
    markers = Array.from(root.querySelectorAll('.binding-map [data-input]'),
      node => [node,node.dataset.input.split(' ')]);
    leftStick = root.querySelector('.left-stick');
    rightStick = root.querySelector('.right-stick');
  }
  picker.addEventListener('change', () => {
    overrides.set(slot,picker.value);
    showLayout();
    paint();
  }, {signal});

  return pad => {
    const nextSlot = pad ? pad.index + ':' + pad.id : '';
    if (slot !== nextSlot) {
      slot = nextSlot;
      controllerIndex = pad?.index;
      for (const input of shown.keys()) if (!labels.has(input)) shown.delete(input);
    }
    const detected = detectLayout(pad);
    picker.dataset.detected = detected;
    picker.options[0].text = 'Auto · ' + layouts[detected].title;
    picker.value = overrides.get(slot) || 'auto';
    showLayout();
    paint();
    schedule();
  };
}
