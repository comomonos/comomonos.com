import assert from 'node:assert/strict';

// At 3× the centre of the tube has three rows per scanline and one RGB triplet per texel.
// Sample the displayed pixels so the test also catches a missing post-processing pass.
async function checkTube(send, evaluate, picture) {
  const clip = {x:picture.x+picture.width/2-30, y:picture.y+picture.height/2-30, width:60, height:60, scale:1};
  const {data} = await send('Page.captureScreenshot',{format:'png',clip});
  const [lines,stripes] = await evaluate(`(async () => {
    const img = new Image();
    img.src = 'data:image/png;base64,${data}';
    await img.decode();
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.drawImage(img,0,0);
    const pixels = ctx.getImageData(0,0,60,60).data;
    let beam = 0, gap = 0, lit = 0, dim = 0;
    for (let i=0; i<60*60; i++) for (let c=0; c<3; c++) {
      const value = pixels[i*4+c];
      if (Math.floor(i/60)%3 === 1) beam += value;
      else gap += value/2;
      if (i%3 === c) lit += value;
      else dim += value/2;
    }
    return [beam/gap,lit/dim];
  })()`);
  assert(lines > 1.3, 'Expected visible scanlines');
  assert(stripes > 1.15, 'Expected RGB phosphor stripes');
}

export async function checkRoom2({send, resize, go, evaluate, until, click, box, pointer, key, settle}) {
  const ready = '!q("#dos") && !q("#video").hidden && document.documentElement.dataset.renderer';
  const mode = () => evaluate('[q("#video").ariaPressed, q("#view").width, q("#view").height]');
  await resize(1280,720);
  await go('/games/comomonos/room2/?webgl');
  await until(ready);
  const pc = await mode();
  assert.equal(pc[0], 'false');
  await key('KeyV');
  const psx = ['true',960,720];
  assert.deepEqual(await mode(), psx);
  const picture = await box('#view');
  assert.equal(picture.width, 960);
  assert.equal(picture.x, 160);
  await checkTube(send,evaluate,picture);
  await evaluate(`['repeat','ctrlKey','metaKey','altKey'].forEach(flag =>
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyV',[flag]:true})))`);
  assert.deepEqual(await mode(), psx);

  // Check that the black corner is outside the tube and the centre can start a drag.
  await evaluate(`(() => {
    window.captures = [];
    q("#view").addEventListener("pointerdown", e => captures.push(e.target.hasPointerCapture(e.pointerId)));
  })()`);
  await pointer(picture.x+2,picture.y+2);
  await pointer(picture.x+picture.width/2,picture.y+picture.height/2);
  assert.deepEqual(await evaluate('captures'), [false,true]);

  // The desk PC owns its keyboard. Changing the room must never filter a working screen.
  await evaluate('q("#things button:nth-last-child(2)").click()');
  await until('q("#keys") === document.activeElement && q("#view").width === innerWidth');
  await key('KeyV');
  assert.deepEqual(await mode(), ['true',1280,720]);
  await key('Escape');
  await until('!q("#video").hidden && q("#view").width === 960');
  assert.deepEqual(await mode(), psx);
  await key('KeyV');
  assert.deepEqual(await mode(), pc);
  await resize(390,844,2,true);
  await click('#video',true);
  assert.deepEqual(await mode(), ['true',780,1688]);
  await resize(844,390,1,true);
  assert.deepEqual(await mode(), ['true',520,390]);
  await evaluate(`Object.defineProperty(navigator, 'getGamepads', {
    configurable:true, value:() => [{connected:true, axes:[], buttons:Array.from({length:9},(_,i) => ({pressed:i === 8}))}]
  })`);
  await settle();
  assert.equal((await mode())[0], 'false');
  await go('/games/comomonos/room2/?webgl&style=psx');
  await until(ready);
  assert.deepEqual(await mode(), ['true',520,390]);
  console.log('Checked Room 2 graphics switching, PSX tube framing and corners, touch, controller and sharp PC close-up');
}
