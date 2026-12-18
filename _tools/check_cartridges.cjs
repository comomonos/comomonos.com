// Run the same mGBA build as the browser in a fresh instance per release.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const create = require('../assets/player/mgba/mgba.js');
const releases = require('../.github/game-releases.json');

async function check(slug, filename) {
  const bytes = fs.readFileSync(path.join(__dirname, '..', 'games', slug, filename));
  const m = await create();
  m._mgbawasm_init();
  const ptr = m._malloc(bytes.length);
  m.HEAPU8.set(bytes, ptr);
  assert(m._mgbawasm_load(ptr, bytes.length, 0, 0, 1, 0, 1), slug + ' failed to load');
  m._free(ptr);
  assert.equal(m._mgbawasm_video_width(), 160);
  assert.equal(m._mgbawasm_video_height(), 144);
  let visible = false;
  for (let frame = 1; frame <= 300; frame++) {
    m._mgbawasm_run_frame();
    if (frame % 30) continue;
    const pixels = new Uint32Array(m.HEAPU8.buffer, m._mgbawasm_video_ptr(), 160 * 144);
    if (pixels.some(value => value !== pixels[0])) {
      visible = true;
      break;
    }
  }
  m._mgbawasm_unload();
  assert(visible, slug + ' produced only blank frames');
  console.log('Booted', filename);
}

(async () => {
  for (const slug of Object.keys(releases)) {
    const {rom} = require('../games/' + slug + '/metadata.json');
    if (rom) await check(slug, rom);
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
