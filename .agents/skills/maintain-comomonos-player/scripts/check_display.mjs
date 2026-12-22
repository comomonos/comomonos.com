import assert from 'node:assert/strict';
import { displayOptions, isMobile } from '../../../../assets/player/display.js';

// Tablets can report desktop user agents, and laptops can have touchscreens.
assert.equal(isMobile({platform:'MacIntel',maxTouchPoints:5},false),true);
assert.equal(isMobile({userAgentData:{platform:'Android',mobile:false}},false),true);
assert.equal(isMobile({userAgent:'iPhone'},false),true);
assert.equal(isMobile({platform:'Win32',maxTouchPoints:10},false),false);
assert.equal(isMobile({},true),true);

// Give each player fresh controls and the same browser storage.
const storage = new Map();
Object.defineProperty(globalThis,'localStorage',{value:{
  getItem: key => storage.get(key) ?? null,
  setItem: (key,value) => storage.set(key,value),
  removeItem: key => storage.delete(key)
}});
Object.defineProperty(globalThis,'navigator',{value:{}});
function launch(touch, filter = 'lcd-shader') {
  globalThis.matchMedia = () => ({matches:touch});
  const buttons = new Map();
  const player = {
    classList: {
      toggle(name,value) { this[name] = value; },
      contains(name) { return this[name]; }
    },
    querySelector(selector) {
      if (!buttons.has(selector)) {
        const button = new EventTarget();
        if (selector === '#lcd-shader, #crt-filter') button.id = filter;
        button.setAttribute = (key,value) => { button[key] = value; };
        button.querySelector = () => ({});
        buttons.set(selector,button);
      }
      return buttons.get(selector);
    }
  };
  const options = displayOptions(player,() => {});
  const click = selector => player.querySelector(selector).dispatchEvent(new Event('click'));
  return {...options,click};
}

const desktop = launch(false);
assert(desktop.hidden() && desktop.settings.integer);
assert.equal(desktop.useShader(false),false);
assert.equal(desktop.useShader(true),true);
const phone = launch(true);
assert(!phone.hidden() && !phone.settings.integer);
phone.click('#toggle-device');
phone.click('#integer-scaling');
phone.set('orientation','portrait');
phone.set('shader',false);
const next = launch(true);
assert(next.hidden() && next.settings.integer);
assert.equal(next.settings.orientation,'portrait');
assert.equal(next.useShader(false),false);
assert.equal(next.useShader(true),false);
next.click('#reset-display');
assert(!next.hidden() && !next.settings.integer);
assert.equal(next.settings.orientation,null);
assert.equal(next.useShader(true),true);
assert.equal(storage.has('player/display'),false);
for (const touch of [false,true]) {
  const adventure = launch(touch,'crt-filter');
  assert(adventure.hidden() && !adventure.useShader(true));
  assert.equal(adventure.settings.integer,!touch);
  adventure.click('#toggle-device');
  adventure.set('shader',true);
  const reopened = launch(touch,'crt-filter');
  assert(!reopened.hidden() && reopened.useShader(true));
  reopened.click('#reset-display');
  assert(reopened.hidden() && !reopened.useShader(true));
  assert.equal(storage.has('player/display'),false);
}
console.log('Checked display defaults, shared settings and reset');
