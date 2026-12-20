import assert from 'node:assert/strict';

export async function checkAdventure({resize, go, evaluate, until, click, box, pointer}) {
  await resize(1440,1120);
  await go('/games/comomonos/');
  await until('q("#standby:enabled") && !q("#output").hidden');
  await click('#show-display');
  await click('#toggle-device');
  await click('#picture-settings');
  await click('#power');
  await until('q("#output").hidden');
  await click('#power');
  await click('#close');
  await until('!q("#output").hidden');
  // A corner outside the curved glass must not activate SDL. The center must.
  await evaluate(`(() => {
    window.hits = [];
    q("iframe").contentWindow.Module.canvas.addEventListener("pointerdown", e => {
      hits.push([e.clientX / e.target.clientWidth, e.clientY / e.target.clientHeight]);
    }, true);
  })()`);
  const r = await box('#screen');
  await pointer(r.left+1,r.top+1);
  await pointer(r.left+r.width/2,r.top+r.height/2);
  assert(await evaluate('hits.length === 1 && hits[0].every(n => Math.abs(n - 0.5) < 0.02)'));
  await click('#standby');
  await until('!q("#wake").hidden');
  await click('#wake');
  await click('#show-display');
  await click('#fullscreen');
  await until('q("#player.expanded")');
  await click('#show-display');
  await click('#fullscreen');
  await until('!q("#player.expanded")');
  await resize(760,520);
  await until('q("#crt-filter").disabled && q("#output").hidden');
  console.log('Checked adventure CRT, pointer alignment, standby, fullscreen and shader threshold');
}
