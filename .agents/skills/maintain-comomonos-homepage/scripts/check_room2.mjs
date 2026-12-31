import assert from 'node:assert/strict';

// Decode the published files too. A missing clip can otherwise pass unnoticed because captions keep working.
async function checkVoices(evaluate) {
  const clips = await evaluate(`(async () => {
    const {lines} = await import('./lines.js');
    const {consoles, ...others} = lines;
    const all = [...Object.values(consoles),...Object.values(others)].flat(2);
    const audio = new OfflineAudioContext(1,1,24000);
    for (const {clip, at, rest} of all) {
      const response = await fetch('./voice/' + clip + '.mp3');
      const buffer = await audio.decodeAudioData(await response.arrayBuffer());
      if (buffer.duration < .5 || (rest && !(at > 0 && at < buffer.duration))) throw Error('Check voice ' + clip);
    }
    return all.map(line => line.clip);
  })()`);
  assert.equal(new Set(clips).size, clips.length);
  console.log('Decoded ' + clips.length + ' Room 2 voices and checked caption timings');
}

// With reduced motion the camera is still. Isolate the last reply from the same picture without lettering.
async function checkCameraCaption(send, evaluate, until, settle) {
  const clip = {x:200,y:540,width:880,height:160,scale:1};
  const capture = async () => {
    await settle();
    return (await send('Page.captureScreenshot',{format:'png',clip})).data;
  };
  const line = await capture();
  await until('!q("#caption").textContent');
  const blank = await capture();
  const [height,colors] = await evaluate(`(async () => {
    const ctx = document.createElement('canvas').getContext('2d',{willReadFrequently:true});
    const pixels = async data => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + data;
      await img.decode();
      Object.assign(ctx.canvas,{width:img.width,height:img.height});
      ctx.drawImage(img,0,0);
      return new Uint32Array(ctx.getImageData(0,0,img.width,img.height).data.buffer);
    };
    const a = await pixels('${line}'), b = await pixels('${blank}');
    const rows = new Set(), shades = new Set();
    for (let i=0; i<a.length; i++) if (a[i] !== b[i]) {
      rows.add(Math.floor(i/ctx.canvas.width));
      shades.add(a[i]);
    }
    return [rows.size,shades.size];
  })()`);
  assert(height > 20 && height < 55, 'Expected one small line on the camera, got ' + height + ' rows');
  assert(colors > 100, 'Expected the tube to shade the letters beyond their flat colour ramp');
}

// At 3× the centre of the tube has three rows per scanline and one RGB triplet per texel.
// Sample the displayed pixels so the test also catches a missing post-processing pass.
async function checkTube(send, evaluate, picture) {
  const clip = {x:picture.x+picture.width/2-30, y:picture.y+picture.height/2-30, width:60, height:390, scale:1};
  const {data} = await send('Page.captureScreenshot',{format:'png',clip});
  const [lines,stripes,lettering] = await evaluate(`(async () => {
    const img = new Image();
    img.src = 'data:image/png;base64,${data}';
    await img.decode();
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.canvas.height = img.height;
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
    // The courier's golden letters must reach the bottom of the tube with the PC overlay hidden.
    const bottom = ctx.getImageData(0,288,60,90).data;
    let gold = 0;
    for (let i=0; i<bottom.length; i+=4) {
      if (bottom[i] > 190 && bottom[i+1] > 120 && bottom[i] > bottom[i+2]+40) gold++;
    }
    return [beam/gap,lit/dim,gold];
  })()`);
  assert(lines > 1.3, 'Expected visible scanlines');
  assert(stripes > 1.15, 'Expected RGB phosphor stripes');
  assert(lettering > 25, 'Expected dialogue inside the CRT');
}

// The case has the colour of old plastic beside the glass, and the room must fill the glass up to its edge.
async function checkMonitor(send, evaluate) {
  const {data} = await send('Page.captureScreenshot',{format:'png'});
  const [plastic,spread,colors,lettering,behind] = await evaluate(`(async () => {
    const img = new Image();
    img.src = 'data:image/png;base64,${data}';
    await img.decode();
    const ctx = document.createElement('canvas').getContext('2d',{willReadFrequently:true});
    Object.assign(ctx.canvas,{width:img.width, height:img.height});
    ctx.drawImage(img,0,0);
    const mean = (x,y,w,h) => {
      const data = ctx.getImageData(x,y,w,h).data, sum = [0,0,0];
      for (let i=0; i<data.length; i++) if (i%4 < 3) sum[i%4] += data[i]*4/data.length;
      return sum;
    };
    const side = mean(118,300,14,60), other = mean(img.width-132,300,14,60), dark = mean(30,300,60,60);
    const seen = new Set(), room = ctx.getImageData(240,60,800,560).data;
    for (let i=0; i<room.length; i+=4*37) seen.add((room[i]>>5)+','+(room[i+1]>>5)+','+(room[i+2]>>5));
    const bottom = ctx.getImageData(240,560,800,150).data;
    let gold = 0;
    for (let i=0; i<bottom.length; i+=4) if (bottom[i] > 190 && bottom[i+1] > 120 && bottom[i] > bottom[i+2]+40) gold++;
    return [side,Math.max(...side.map((value,i) => Math.abs(value-other[i]))),seen.size,gold,Math.max(...dark)];
  })()`);
  assert(plastic[0] > 25 && plastic[0] >= plastic[1] && plastic[1] > plastic[2], 'Expected the beige case of the monitor');
  assert(behind < 8, 'Expected darkness beside the monitor');
  assert(spread < 25, 'Expected the same case on both sides');
  assert(colors > 25, 'Expected the room inside the monitor');
  assert(lettering > 200, 'Expected dialogue inside the monitor');
}

// A direct visit and a climb from the lab use the same scene. Test against the game folders,
// independently of the two ways of reading the site's galleries.
async function checkTreehouse({resize,go,click,evaluate,until,key,settle,pointer},games) {
  const upstairs = 'document.documentElement.dataset.room === "treehouse" && location.hash === "#treehouse"';
  const downstairs = 'document.documentElement.dataset.room === "lab" && !location.hash';
  const climb = () => evaluate('q("#things button:last-child").click()');
  await resize(960,720);
  await go('/games/comomonos/room2/?webgl#treehouse');
  await key('Space');
  await until('!q("#dos") && ' + upstairs);
  // Start walking straight from the entrance. No visit button or click on a monkey.
  const exchanges = await evaluate('import("./lines.js").then(({lines}) => lines.workshop)');
  assert(exchanges.every(scene => new Set(scene.map(turn => turn.who)).size > 1));
  await key('ArrowDown',true);
  await until('q("#caption").textContent');
  const opening = await evaluate('q("#caption").textContent');
  const exchange = exchanges.find(([first]) => opening.endsWith(first.text));
  assert(exchange, 'Expected a spontaneous conversation, heard ' + opening);
  for (const [i,{text,clip}] of exchange.entries()) {
    await until(`q("#caption").textContent.endsWith(${JSON.stringify(text)})`);
    await until(`performance.getEntriesByType("resource").some(r => r.name.endsWith("/voice/${clip}.mp3"))`);
    assert.equal(await evaluate('q("#back").getAttribute("aria-label")'),'Back to the website');
    if (i === 1) await key('ArrowDown',false);
  }
  await until('!q("#caption").textContent');
  // An old copy of a shared dependency can prevent the entire room from starting.
  const revisions = await evaluate(`performance.getEntriesByType('resource').map(r => new URL(r.name))
    .filter(url => url.pathname.startsWith(location.pathname) && !url.pathname.includes('/three/') && url.pathname.endsWith('.js'))
    .map(url => url.searchParams.get('v'))`);
  assert(revisions.length && revisions[0] && new Set(revisions).size === 1,'Load all Room 2 modules at the same revision');
  for (const [i,section] of ['games','experiments'].entries()) {
    const expected = games.filter(game => game.section === section)
      .sort((a,b) => (a.order ?? 1000)-(b.order ?? 1000) || a.slug.localeCompare(b.slug))
      .map(game => game.slug);
    assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll(".shelves section:nth-child(${i+1}) [data-slug]"),
      el => el.dataset.slug)`),expected);
  }
  await climb();
  await until(downstairs);
  await key('KeyV');
  await climb();
  await until(upstairs);
  assert.equal(await evaluate('document.documentElement.dataset.graphics'),'pc');
  await key('KeyV');
  await key('KeyG');
  await until('q("#library").open');
  assert(!await evaluate('performance.getEntriesByType("resource").some(r => /[.](gb|gbc|gba|wasm)$|instructions[.]html/.test(r.name))'));
  await click('#troop');
  // Hit every member of the crew in the wide shot. Each opens their own scene and recording.
  for (const [name,x,y,clip] of [
    ['Samu',216,353,'squeak-1'], ['Dago',403,291,'cover-1'],
    ['Lobo',571,379,'freezer-1'], ['Kartones',770,386,'north-1']
  ]) {
    await settle();
    await pointer(x,y);
    await until(`q("#caption").textContent.startsWith("${name}:")`);
    await until(`performance.getEntriesByType("resource").some(r => r.name.endsWith("/voice/${clip}.mp3"))`);
    await key('Escape');
    await until('!q("#caption").textContent && ' + upstairs);
  }
  await evaluate('[...q("#things").children].find(b => b.textContent === "Listen to Samu").click()');
  await until('q("#caption").textContent.startsWith("Samu:")');
  await pointer(480,360);
  await until('!q("#caption").textContent && ' + upstairs);
  await click('#games');
  await click('[data-slug="comomonos"]');
  await until('q("#adventure")?.contentDocument?.querySelector("#standby:enabled")');
  await evaluate('q("#adventure").contentDocument.querySelector("#leave-game").click()');
  await until('!q("#adventure") && ' + upstairs);

  await resize(390,844,2,true);
  await click('#floor',true);
  await until(downstairs);
  await click('#games',true);
  assert(await evaluate('q("#library").scrollWidth <= q("#library").clientWidth'));
  await click('[data-slug="gritmoon"]',true);
  await until(upstairs + ' && q("#shortcuts").hidden && !q("#status").textContent && performance.getEntriesByType("resource").some(r => r.name.endsWith("/gritmoon.gb"))');
  await click('#back',true);
  await until('!q("#shortcuts").hidden && ' + upstairs);
  // The same cartridge should still be in the machine after a round trip.
  await click('#floor',true);
  await until(downstairs);
  await click('#floor',true);
  await until(upstairs);
  await click('#games',true);
  await click('[data-slug="gritmoon"]',true);
  await until('q("#shortcuts").hidden');
  await settle();
  assert.equal(await evaluate('performance.getEntriesByType("resource").filter(r => r.name.endsWith("/gritmoon.gb")).length'),1);
  await key('Escape');

  // Controller Start, D-pad across and confirm. The next press of the top face button returns to the lab.
  await evaluate(`Object.defineProperty(navigator,'getGamepads',{configurable:true,value:() => [
    {connected:true,axes:[],buttons:Array.from({length:16},(_,i) => ({pressed:i === window.down}))}
  ]})`);
  const press = async index => {
    await evaluate('window.down = ' + index);
    await settle();
    await evaluate('window.down = -1');
    await settle();
  };
  await press(9);
  await until('q("#library").open');
  await press(15);
  assert(await evaluate('q(".shelves section:last-child").contains(document.activeElement)'));
  await press(0);
  await until(downstairs + ' && q("#shortcuts").hidden');
  await press(3);
  await until('!q("#shortcuts").hidden && !q("#library").open');
  console.log('Checked both floors, game list order, lazy loading, troop, adventure, touch and controller launches');
}

export async function checkRoom2(browser, games) {
  const {send, resize, go, evaluate, until, box, pointer, key, settle} = browser;
  const ready = '!q("#dos") && document.documentElement.dataset.renderer';
  const mode = () => evaluate('[document.documentElement.dataset.graphics, q("#view").width, q("#view").height]');
  // The zoom after loading, the zoom to a device and a turned phone take a while on a slow renderer.
  const expectMode = async expected => {
    const deadline = Date.now()+20000;
    while (Date.now() < deadline && String(await mode()) !== String(expected)) await settle();
    assert.deepEqual(await mode(), expected);
  };
  await resize(1280,720);
  await go('/games/comomonos/room2/?webgl');
  await key('Space'); // Unlock audio while the DOS screen is still up.
  await until(ready);
  const psx = ['psx',960,720], pc = ['pc',1280,720];
  await expectMode(psx);
  const picture = await box('#view');
  assert.equal(picture.width, 960);
  assert.equal(picture.x, 160);
  assert(await evaluate('!q("#video") && !document.body.innerText.includes("PSX")'));
  await until('q("#caption").textContent');
  await until('performance.getEntriesByType("resource").some(r => r.name.endsWith("/voice/arrive.mp3"))');
  assert.equal(await evaluate('performance.getEntriesByType("resource").filter(r => r.name.includes("/voice/")).length'),1);
  await settle();
  await checkTube(send,evaluate,picture);
  await key('KeyV');
  await expectMode(pc);
  await until('q("#caption").textContent');
  await settle();
  await checkMonitor(send,evaluate);
  assert(await evaluate('!q("#video") && !document.body.innerText.includes("PSX")'));
  await key('KeyV');
  await expectMode(psx);
  await evaluate(`['repeat','ctrlKey','metaKey','altKey'].forEach(flag =>
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyV',[flag]:true})))`);
  await expectMode(psx);

  // Check that the black corner is outside the tube and the centre can start a drag.
  await evaluate(`(() => {
    window.captures = [];
    q("#view").addEventListener("pointerdown", e => captures.push(e.target.hasPointerCapture(e.pointerId)));
  })()`);
  await pointer(picture.x+2,picture.y+2);
  await pointer(picture.x+picture.width/2,picture.y+picture.height/2);
  assert.deepEqual(await evaluate('captures'), [false,true]);
  // The case of the monitor is part of the canvas, but it is no part of the room.
  await key('KeyV');
  await pointer(125,360);
  await pointer(640,600);
  assert.deepEqual(await evaluate('captures'), [false,true,false,true]);
  await key('KeyV');

  // The room starts in the dark. The switch lights it in both modes and darkens it again.
  const brightness = async () => {
    const {data} = await send('Page.captureScreenshot',{format:'png'});
    return evaluate(`(async () => {
      const img = new Image();
      img.src = 'data:image/png;base64,${data}';
      await img.decode();
      const ctx = document.createElement('canvas').getContext('2d');
      Object.assign(ctx.canvas,{width:640, height:240});
      ctx.drawImage(img,320,360,640,240,0,0,640,240);
      return ctx.getImageData(0,0,640,240).data.reduce((sum,value,i) => sum+(i%4 < 3 ? value : 0),0)/460800;
    })()`);
  };
  // A slow renderer needs a while to show a change.
  const expectBrightness = async (accept, message) => {
    const deadline = Date.now()+20000;
    let value = await brightness();
    while (!accept(value) && Date.now() < deadline) value = await brightness();
    assert(accept(value), message+': '+value);
    return value;
  };
  const flip = () => evaluate('[...document.querySelectorAll("#things button")].at(-3).click()');
  for (const look of [psx,pc]) {
    await expectMode(look);
    await settle();
    const dark = await brightness();
    await flip();
    const bright = await expectBrightness(value => value > dark*1.25,'Expected light, brighter than '+dark);
    await flip();
    await expectBrightness(value => value < bright*.8,'Expected a dark room again, darker than '+bright);
    await key('KeyV');
  }
  await expectMode(psx);

  // The security monitor opens in both modes. Its picture is not black, and the arrow keys turn the camera.
  const conversations = await evaluate('import("./lines.js").then(({lines}) => lines.upstairs)');
  let previous;
  for (const look of [psx,pc]) {
    await expectMode(look);
    await evaluate('[...document.querySelectorAll("#things button")].at(-4).click()');
    await until('q("#view").width === innerWidth && q("#back").getAttribute("aria-label") === "Back to Room 2"');
    await until('q("#caption").textContent');
    const opening = await evaluate('q("#caption").textContent');
    const scene = conversations.find(([first]) => opening.endsWith(first.text));
    assert(scene, 'Unexpected opening on the camera: ' + opening);
    assert.notEqual(scene, previous);
    previous = scene;
    for (const {text,clip} of scene) {
      await until(`q("#caption").textContent.endsWith(${JSON.stringify(text)})`);
      await until(`performance.getEntriesByType("resource").some(r => r.name.endsWith("/voice/${clip}.mp3"))`);
    }
    await checkCameraCaption(send,evaluate,until,settle);
    // Two equal pictures in a row mean that the way to the monitor is over.
    let before = -9;
    await expectBrightness(value => {
      const calm = value > 8 && Math.abs(value-before) < .4;
      before = value;
      return calm;
    },'Expected a calm picture on the security monitor');
    await key('ArrowRight',true);
    await expectBrightness(value => Math.abs(value-before) > 1.5,'Expected the camera to turn away from '+before);
    await key('ArrowRight',false);
    await key('Escape');
    await expectMode(look);
    await key('KeyV');
  }
  await expectMode(psx);

  // The desk PC owns its keyboard. Changing the room must never filter a working screen.
  await evaluate('q("#things button:nth-last-child(2)").click()');
  await until('q("#keys") === document.activeElement && q("#view").width === innerWidth');
  await key('KeyV');
  await expectMode(['psx',1280,720]);
  await key('Escape');
  await until('q("#view").width === 960');
  await expectMode(psx);
  await key('KeyV');
  await expectMode(pc);
  await resize(390,844,2,true);
  await key('KeyV');
  // The former mode button must leave the top right of the room available to touch.
  assert(await evaluate('document.elementFromPoint(350,40) === q("#view")'));
  await pointer(350,40,true);
  await expectMode(['psx',780,1688]);
  await resize(844,390,1,true);
  await expectMode(['psx',520,390]);
  await evaluate(`Object.defineProperty(navigator, 'getGamepads', {
    configurable:true, value:() => [{connected:true, axes:[], buttons:Array.from({length:9},(_,i) => ({pressed:i === 8}))}]
  })`);
  await settle();
  assert.equal((await mode())[0], 'pc');
  await go('/games/comomonos/room2/?webgl&style=pc');
  await until(ready);
  assert.equal((await mode())[0], 'pc');
  await go('/games/comomonos/room2/?webgl&style=psx');
  await key('Space');
  await until(ready);
  await expectMode(['psx',520,390]);
  // In this disposable profile the PC has just lost its disk. The first line must start before Escape.
  await evaluate('localStorage.setItem("room2/disk", JSON.stringify({formatted:true, told:false}))');
  await evaluate('q("#things button:nth-last-child(2)").click()');
  await until('q("#keys") === document.activeElement && q("#caption").textContent.startsWith("Lobo:")');
  await until('performance.getEntriesByType("resource").some(r => r.name.endsWith("/voice/format-01-lobo.mp3"))');
  await key('Escape');
  assert(await evaluate('q("#caption").textContent.startsWith("Lobo:") && !JSON.parse(localStorage.getItem("room2/disk")).told'));
  await checkVoices(evaluate);
  await checkTreehouse(browser,games);
  console.log('Checked Room 2 PSX default, PC monitor, dialogue, graphics switching without a badge, framing and corners of both screens, light switch, camera view, touch, controller and sharp PC close-up');
}
