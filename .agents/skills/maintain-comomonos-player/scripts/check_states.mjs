import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import create from '../../../../assets/player/mgba/mgba.js';
import { cartridge } from '../../../../assets/player/emulator.js';

// Use the browser wrapper and the shipped core, with throwaway battery saves.
const storage = new Map();
Object.defineProperty(globalThis,'localStorage',{value:{
  getItem: key => storage.get(key) ?? null,
  setItem: (key,value) => storage.set(key,value)
}});

for (const slug of ['gravebell','grimfish','gutshift']) {
  const folder = new URL('../../../../games/' + slug + '/',import.meta.url);
  const {rom} = JSON.parse(readFileSync(new URL('metadata.json',folder)));
  const bytes = readFileSync(new URL(rom,folder));
  const core = await create();
  const game = cartridge(core,rom,bytes,null,assert.fail);
  const period = 1e9 / core._mgbawasm_framerate_micro();
  for (let i=0;i<150;i++) game.step(period);
  const first = game.saveState();
  const counter = core._mgbawasm_frame_counter();
  const next = game.step(period).slice();
  game.key('start',true);
  for (let i=0;i<90;i++) game.step(period);
  const second = game.saveState();
  const later = core._mgbawasm_frame_counter();
  assert.throws(() => game.loadState(first.subarray(1)));
  const mismatch = first.slice();
  mismatch[0] ^= 1;
  assert.throws(() => game.loadState(mismatch));
  assert.equal(core._mgbawasm_frame_counter(),later);

  const restored = game.loadState(first);
  assert.deepEqual(restored,first.subarray(game.stateBytes));
  assert.equal(core._mgbawasm_frame_counter(),counter);
  assert.deepEqual(game.step(period),next);
  game.loadState(second);
  assert.equal(core._mgbawasm_frame_counter(),later);
  game.destroy();

  const battery = storage.get(rom + '/sram');
  const reopened = cartridge(await create(),rom,bytes,null,assert.fail);
  reopened.loadState(first);
  assert.deepEqual(reopened.step(period),next);
  reopened.destroy();
  assert.equal(storage.get(rom + '/sram'),battery);
  console.log('Restored save states for',rom);
}
