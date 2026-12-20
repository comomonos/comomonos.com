import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {withBrowser} from './browser.mjs';
import {checkPlayer} from '../../maintain-comomonos-player/scripts/check_browser.mjs';
import {checkAdventure} from '../../maintain-comomonos-crt/scripts/check_browser.mjs';

const site = process.argv[2] || fileURLToPath(new URL('../../../../', import.meta.url));
const games = readdirSync(join(site, 'games'), {withFileTypes:true})
  .filter(entry => entry.isDirectory())
  .map(({name}) => ({slug:name, ...JSON.parse(readFileSync(join(site,'games',name,'metadata.json')))}));

await withBrowser(async browser => {
  const {send, resize, go, click, evaluate, until} = browser;
  await send('Emulation.setEmulatedMedia', {features:[{name:'prefers-reduced-motion', value:'reduce'}]});
  await resize(1280,800);
  await go('/#games');
  await until('q("[data-cartridge]")');
  for (const section of ['games','experiments']) {
    const expected = games.filter(g => g.section === section)
      .sort((a,b) => (a.order ?? 1000) - (b.order ?? 1000) || a.slug.localeCompare(b.slug))
      .map(g => [g.slug, g.rom ? '#play/' + g.slug : g.url || g.itch]);
    assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('#${section} .game'),
      el => [el.dataset.slug, el.getAttribute('href')])`), expected);
  }
  assert(!await evaluate('performance.getEntriesByType("resource").some(r => /[.](gb|gbc|gba)$|instructions[.]html/.test(r.name))'));
  for (const [w,h] of [[390,844],[844,390],[768,1024],[1280,800]]) {
    await resize(w,h);
    assert(await evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Gallery overflow at ' + w);
  }
  console.log('Checked gallery discovery, destinations, lazy loading and responsive widths');
  await click('[data-cartridge="grimfish"]');
  await checkPlayer(browser);
  await checkAdventure(browser);
}, site);
