import assert from 'node:assert/strict';

export async function checkPlayer({resize, go, click, pointer, key, box, evaluate, until, settle}) {
  const ready = 'q("#player[open] .lcd:not(.starting) canvas") && !q("#pause").disabled && !q("#player dialog[open]")';
  const playing = ready + ' && q(".pause-menu").hidden';
  const paused = ready + ' && !q(".pause-menu").hidden && document.activeElement === q("#resume")';
  const frame = 'q(".lcd canvas").toDataURL()';
  const menu = '#player-menu .close-panel';
  const upright = 'q(".device-face").viewBox.baseVal.height > q(".device-face").viewBox.baseVal.width';
  const fullscreen = 'document.fullscreenElement === document.documentElement && q("#fullscreen").getAttribute("aria-checked") === "true"';
  const windowed = '!document.fullscreenElement && q("#fullscreen").getAttribute("aria-checked") === "false"';
  const buttons = {choose:0,B:1,west:2,menu:3,previous:4,next:5,up:12,down:13,left:14,right:15};
  async function pad(name,down,index = 2) {
    for (const pressed of down === undefined ? [true,false] : [down]) {
      const target = 'navigator.getGamepads()[' + index + ']';
      await evaluate(target + (name === 'stickDown' ? '.axes[1] = ' + Number(pressed)
        : '.buttons[' + (buttons[name] ?? name) + '] = {pressed:' + pressed + '}'));
      await settle();
    }
  }
  const leave = async () => {
    await click('#leave-game');
    await until('!q("#player").open');
  };
  const screen = async (width,height,dpr) => {
    await settle();
    const r = await box('.lcd canvas');
    const scale = Math.round(r.width*dpr/width);
    assert(scale >= 1);
    assert(Math.abs(r.width*dpr - scale*width) < 0.1);
    assert(Math.abs(r.height*dpr - scale*height) < 0.1);
    assert.equal(Math.round(r.right*dpr) - Math.round(r.left*dpr), width*scale);
    assert.equal(Math.round(r.bottom*dpr) - Math.round(r.top*dpr), height*scale);
    assert.equal(await evaluate('q("#lcd-shader").disabled'), scale < 3);
  };
  await until(playing);
  assert.equal(await evaluate('location.hash'), '#play/grimfish');
  await screen(160,144,1);
  // Both placements fit at 5×. One more pixel beside the game should
  // split the toolbar without moving Pause or Saves into the left group.
  for (const [width,side] of [[900,false],[901,true]]) {
    await resize(width,820);
    await screen(160,144,1);
    assert.equal(await evaluate('q("#player").classList.contains("side-tools")'),side);
    const game = await box('.housing');
    assert.equal(game.width,800);
    for (const id of ['leave-game','game-itch','pause','show-states','show-audio','show-display','show-controls','download','show-info']) {
      const tool = await box('#' + id);
      if (!tool.width) continue;
      const left = id === 'leave-game' || id === 'game-itch';
      assert(left ? tool.right <= width/2 : tool.left >= width/2,id + ' changed sides');
      if (side) assert(left ? tool.right <= game.left : tool.left >= game.right);
      else assert(tool.bottom <= game.top);
    }
  }
  await resize(345,355);
  await screen(160,144,1);
  assert(await evaluate('q("#lcd-shader").disabled'));
  await resize(150,240);
  await until('!q("#size-warning").hidden');
  await resize(1280,800);
  await until('q("#size-warning").hidden');
  await key('Escape');
  await until('q("#player-menu").open && document.activeElement === q("#display-tab")');
  assert(await evaluate('q("#rotate").disabled && q("#rotate small").offsetHeight && q("#rotate small").textContent.includes("Show device")'));
  await click('#fullscreen');
  await until(fullscreen);
  await click(menu);
  await until('!q("#player-menu").open && document.fullscreenElement');
  await key('KeyO');
  await click('#fullscreen');
  await until(windowed);
  await click('#toggle-device');
  await resize(844,390);
  await until('q("#rotate").disabled && q("#rotate small").textContent.includes("window")');
  assert(await evaluate('q("#lcd-shader").disabled && q("#lcd-shader small").offsetHeight'));
  await resize(900,760,1.25);
  await screen(160,144,1.25);
  assert(await evaluate('!q("#rotate").disabled && q("#rotate small").hidden'));
  await click('#rotate');
  await screen(160,144,1.25);
  await click('#reset-display');
  await click('#audio-tab');
  await click('#mute');
  assert(await evaluate('q("#show-audio use").getAttribute("href").endsWith("#mute")'));
  await click('#mute');
  await click('#guide-tab');
  await until('q(".instructions article")');
  await click('#controls-tab');
  assert(await evaluate(upright));
  await click('#keyboard-tab');
  await key('KeyX',true);
  assert(await evaluate('q("#pressed-keys").textContent.includes("X")'));
  await key('KeyX',false);
  await click('#controller-tab');
  assert(await evaluate('!q(".input-message").hidden && !q("#pad-layout").offsetWidth'));
  await evaluate(`(() => {
    const pad = (id,index) => ({id, index, connected:true, mapping:'standard', axes:[0,0,0,0], buttons:[]});
    const pads = [pad('Xbox Elite Series 2',0), null, pad('DualSense Edge Wireless Controller with a very long name',2)];
    Object.defineProperty(navigator,'getGamepads',{value:()=>pads});
    dispatchEvent(new Event('gamepadconnected'));
  })()`);
  assert.equal(await evaluate('q(".pad-status span").textContent'),'');
  await click('#test-pad');
  assert.equal(await evaluate('q("#test-pad").textContent'),'Finish test with Y or Esc');
  await key('Escape');
  assert(await evaluate('q("#player-menu").open && !q("#controller-panel").hidden && q("#test-pad").getAttribute("aria-pressed") === "false"'));

  // Firefox on Linux reports the opposite pair for these two driver names.
  // Check each side of the correction, including the already-correct xpad name.
  async function checkXY(id,x,y) {
    await evaluate(`(() => {
      navigator.getGamepads()[0].id = ${JSON.stringify(id)};
      dispatchEvent(new Event('gamepadconnected'));
    })()`);
    await click('#test-pad');
    await pad(x,true,0);
    assert(await evaluate('q("#pressed-buttons").textContent === "X" && q(".pad-shell [data-input=west].lit")'),id);
    await pad(x,false,0);
    await until('!q("#pressed-buttons").textContent');
    await pad(y,true,0);
    assert(await evaluate('q("#pressed-buttons").textContent === "Y" && q("#test-pad").getAttribute("aria-pressed") === "false"'),id);
    await pad(y,false,0);
    await until('!q("#pressed-buttons").textContent');
  }
  const xbox = ['045e-0b4e-Microsoft XBOX Controller','045e-0b12-Microsoft Xbox Controller'];
  for (const id of xbox) await checkXY(id,2,3);
  await evaluate('Object.defineProperty(navigator,"userAgent",{configurable:true,value:"Mozilla/5.0 (X11; Linux x86_64) Gecko/20100101 Firefox/162.0"})');
  for (const id of xbox) await checkXY(id,3,2);
  await checkXY('045e-0b12-Microsoft Xbox Series S|X Controller',2,3);
  await evaluate('delete navigator.userAgent');
  await click('#pad-choice button:last-child');
  assert(await evaluate('q("#pad-layout span").textContent.includes("DualSense")'));
  await click('#test-pad');
  assert.equal(await evaluate('q("#test-pad").textContent'),'Finish test with △ or Esc');
  await pad('B',true);
  assert(await evaluate('q("#player-menu").open && q(".device-map [data-action=B].lit")'));
  await pad('B',false);
  await pad('menu');
  assert(await evaluate('q("#test-pad").getAttribute("aria-pressed") === "false"'));
  assert(await evaluate('q("#player-menu").open && !q("#pad-hint [data-pad=B]") && q(".pad-shell [data-input=west].spare")'));
  for (const [w,h] of [[1280,800],[360,740]]) {
    await resize(w,h);
    assert((await box('#pad-choice')).bottom <= (await box('#pad-layout')).top);
    assert(await evaluate('Array.from(document.querySelectorAll(".pad-heading span")).every(e => e.scrollWidth <= e.clientWidth + 1)'));
  }
  await pointer(2,2);
  await until('!q("#player-menu").open');
  await resize(1280,800);
  await pad('menu',undefined,0);
  assert(!await evaluate('q("#player-menu").open'));
  await pad('menu');
  await until('q("#player-menu").open && q("#display-tab") === document.activeElement');
  await evaluate(`(() => {
    const pads = navigator.getGamepads();
    pads[2].connected = false;
    dispatchEvent(new Event('gamepaddisconnected'));
    pads[2].connected = true;
    dispatchEvent(new Event('gamepadconnected'));
  })()`);
  await pad('stickDown');
  await pad('down');
  assert(await evaluate('document.activeElement === q("#fullscreen")'), 'Skip disabled Rotate');
  await evaluate('document.documentElement.requestFullscreen = () => Promise.reject(new Error("Blocked"))');
  await pad('choose');
  assert(await evaluate(windowed + ' && q("#fullscreen small").innerText.includes("Enter")'));
  await evaluate('delete document.documentElement.requestFullscreen');
  await pad('previous');
  await pad('down');
  await pad('left');
  assert.equal(await evaluate('q("#volume").value'), '95');
  await pad('right');
  await pad('next');
  await pad('right');
  await pad('down');
  await pad('left');
  assert(await evaluate('document.activeElement === q("#keyboard-tab")'));
  await pad('next');
  await until('q("#guide").offsetWidth && q(".instructions article")');
  await pad('down');
  assert(await evaluate('q(".instructions").scrollTop > 0'));
  await pad('B',true);
  assert(await evaluate('q("#player-menu").open && !q("#guide").hidden'), 'B must leave the menu open');
  await pad('menu');
  await until('!q("#player-menu").open && document.activeElement === q(".lcd")');
  await settle();
  assert(!await evaluate('q("[data-key=B].held")'), 'A held B must not carry over into gameplay');
  await pad('B',false);
  await pad('west');
  assert(await evaluate('!q("#player-menu").open && q(".pause-menu").hidden'), 'Left face button must not pause');
  await pad('B',true);
  assert(await evaluate('q("[data-key=B].held")'), 'B must still work during play');
  await pad('B',false);
  await click('#pause');
  await pad('down');
  await pad('choose');
  await until('q("#confirm-restart").open');
  await pad('B');
  assert(await evaluate('q("#confirm-restart").open'));
  await pad('menu');
  await until('!q("#confirm-restart").open && !q(".pause-menu").hidden');
  await click('#restart');
  await click('#confirm-restart [value=restart]');
  await until(playing);
  console.log('Checked scaling, rotation hints, fullscreen, keyboard and controller menus, input testing and restart');

  // Restart leaves the previous autosave alone. Save the new game before playing.
  await click('#pause');
  const manual = await evaluate(frame);
  await click('#show-states');
  await until('q("#state-list h4")?.textContent === "Autosave" && !q("#state-list").inert');
  await click('#new-state');
  await until('q("#state-list h4")?.textContent === "Save 1"');
  await click(menu);
  await leave();
  assert.equal(await evaluate('location.hash'), '#games');
  await click('[data-cartridge="grimfish"]');
  await until(paused);
  assert(await evaluate(frame) === manual, 'Reopen on the latest manual save');
  await pad('choose');
  await until(playing);
  await key('Enter');
  await click('#pause');
  const automatic = await evaluate(frame);
  await click('#show-states');
  await until('q("#state-list h4")?.textContent === "Autosave" && !q("#state-list").inert');
  const stamp = await evaluate('q("#state-list time").dateTime');
  await click(menu);
  await leave();
  await go('/#play/grimfish');
  await until(paused);
  await settle();
  assert(await evaluate(frame) === automatic, 'Stay paused on the latest autosave');
  await leave();
  await go('/#play/grimfish');
  await until(paused);
  await click('#show-states');
  await until('!q("#state-list").inert && q("#state-list h4")');
  assert.equal(await evaluate('q("#state-list time").dateTime'), stamp, 'Leaving before Resume must preserve the autosave');
  assert.equal(await evaluate('q("#state-list").childElementCount'), 2);
  await click('[aria-label="Load Save 1"]');
  await click('#state-list .state-edit:not([hidden]) [type=submit]');
  await until(playing);
  await leave();
  await go('/?reload#play/grimfish');
  await until(paused);
  await key('Enter');
  await until(playing);
  await leave();
  console.log('Checked paused restoration of manual saves and autosaves, Resume and loading an older save');

  await go('/#play/gravebell');
  await until(playing);
  await key('KeyO');
  await click('#controls-tab');
  assert(await evaluate('q("#player").dataset.device === "classic" && q(".handheld").dataset.layout === "landscape" && ' + upright));
  await click('#display-tab');
  await click('#fullscreen');
  await until(fullscreen);
  await click(menu);
  await leave();
  await until('!document.fullscreenElement');

  // A new document resets keyboard detection on touch-first devices.
  await resize(390,844,2,true);
  await go('/?mobile#play/gutshift');
  await until(playing);
  assert(await evaluate('!q("#player").classList.contains("screen-only") && q(".handheld").dataset.layout === "fold"'));
  await resize(844,390,2,true);
  await until('q(".handheld").dataset.layout === "wide"');
  await click('#show-controls',true);
  assert(!await evaluate(upright));
  await click('#keyboard-tab',true);
  assert(await evaluate('!q(".input-message").hidden && !q(".keyboard-map").offsetWidth'));
  await click('#touch-tab',true);
  await click('#always-touch',true);
  await click('#display-tab',true);
  await click('#fullscreen',true);
  await until(fullscreen);
  await evaluate('document.exitFullscreen()');
  await until(windowed);
  await click('#toggle-device',true);
  await click('#integer-scaling',true);
  await click(menu,true);
  await screen(240,160,2);
  await resize(640,320,2,true);
  assert((await box('[data-virtual="A"]')).right <= (await box('#show-info')).left);
  await resize(844,390,2,true);
  await click('[data-virtual="A"]',true);
  await click('#show-display',true);
  await click('#reset-display',true);
  await click(menu,true);
  await leave();
  await go('/?mobile#play/gutshift');
  await until(paused);
  await click('#restart',true);
  await click('#confirm-restart [value=restart]',true);
  await until(playing);
  await leave();
  console.log('Checked Advance orientation, touch controls, keyboard availability and restarting after automatic restore');
}
