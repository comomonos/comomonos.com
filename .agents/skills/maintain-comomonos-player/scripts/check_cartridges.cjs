// Exercise every hosted cartridge with the same core as the browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const create = require('../../../../assets/player/mgba/mgba.js');
const games = path.resolve(__dirname, '../../../../games');

async function check(folder, filename) {
  const bytes = fs.readFileSync(path.join(folder, filename));
  const advance = filename.endsWith('.gba');
  const [width, height] = advance ? [240, 160] : [160, 144];
  const m = await create();
  m._mgbawasm_init();
  const ptr = m._malloc(bytes.length);
  m.HEAPU8.set(bytes, ptr);
  assert(m._mgbawasm_load(ptr, bytes.length, 0, 0, advance ? 0 : 1, 0, 1), filename + ' failed to load');
  m._free(ptr);
  assert.equal(m._mgbawasm_video_width(), width);
  assert.equal(m._mgbawasm_video_height(), height);
  let visible = false;
  for (let frame = 1; frame <= 300; frame++) {
    m._mgbawasm_run_frame();
    if (frame % 30) continue;
    const pixels = new Uint32Array(m.HEAPU8.buffer, m._mgbawasm_video_ptr(), width * height);
    if (pixels.some(value => value !== pixels[0])) {
      visible = true;
      break;
    }
  }
  m._mgbawasm_unload();
  assert(visible, filename + ' produced only blank frames');
  console.log('Booted', filename);
}

(async () => {
  for (const entry of fs.readdirSync(games, {withFileTypes: true})) {
    if (!entry.isDirectory()) continue;
    const folder = path.join(games, entry.name);
    const {rom} = JSON.parse(fs.readFileSync(path.join(folder, 'metadata.json')));
    if (rom) await check(folder, rom);
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
