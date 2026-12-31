// Plays the treehouse in real browsers: node check_treehouse.mjs [folder for screenshots] [part...]
// The parts do not depend on each other and run at the same time, each in its own browser.
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';

const url = '/games/comomonos/treehouse/';

function tools(page, shots) {
  const {send, evaluate, until, screenshot} = page;
  const state = () => evaluate('window.treehouse?.state');
  const touch = (type, ...points) => send('Input.dispatchTouchEvent',{type, touchPoints:points.map(([x,y]) => ({x,y}))});
  return {
    ...page, state, touch, shots,
    check(condition, text) { if (!condition) throw Error('Treehouse: ' + text); },
    shot: async name => { if (shots) writeFileSync(join(shots,name + '.png'),await screenshot()); },
    mouse: (type, x, y, more) => send('Input.dispatchMouseEvent',{type, x, y, ...more}),
    open: async (...size) => {
      await page.resize(...size);
      await page.go(url);
      await until('window.treehouse?.state.ground');
    },
    /* Hold the arrows toward x, with Space down, until the state is as asked. The page itself presses the keys. */
    steer: (x, done, coast = 0) => evaluate(`new Promise((resolve,reject) => {
      const send = (type,code) => dispatchEvent(new KeyboardEvent(type,{code, bubbles:true}));
      let held = '', steps = 0;
      const hold = code => { if (code === held) return; if (held) send('keyup',held); if (code) send('keydown',code); held = code; };
      send('keydown','Space');
      requestAnimationFrame(function next() {
        const {x, y, vx, vy, vine, line, wall, stride} = window.treehouse.state, way = window.treehouse.level.away(x,${x})-vx*${coast};
        if (${done} || ++steps > 480) {
          hold('');
          send('keyup','Space');
          return steps > 480 ? reject(Error('The courier never got to ${done} from '+x+', '+y)) : resolve();
        }
        hold(Math.abs(way) < 3 ? '' : way > 0 ? 'ArrowRight' : 'ArrowLeft');
        requestAnimationFrame(next);
      });
    })`),
    /* A click on a place of the world that is in the view from farthest away */
    walk: async (x, y) => {
      await evaluate(`document.querySelector('#world').focus?.()`);
      for (let i=0; i<6; i++) await evaluate(`dispatchEvent(new KeyboardEvent('keydown',{key:'-', bubbles:true}))`);
      // Click when the view is at rest, or the click lands beside the place.
      const place = () => evaluate(`window.treehouse.toPage(${x},${y}-3)`);
      await wait(400);
      let at = await place();
      for (let i=0, still=0; i<40 && still<3; i++) {
        await wait(100);
        const next = await place();
        still = Math.hypot(next.x-at.x,next.y-at.y) < 1 ? still+1 : 0;
        at = next;
      }
      await page.pointer(at.x,at.y);
      // A short way can be over before the first look.
      const there = `(({x,y,ground}) => ground && Math.abs(x-${x}) <= 12 && Math.abs(y-${y}) <= 8)(window.treehouse.state)`;
      await until(`window.treehouse.state.route || ${there}`).catch(() => { throw Error(`Treehouse: a click on ${x}, ${y} at ${at.x}, ${at.y} of the page sends nobody`); });
      await until('!window.treehouse.state.route');
      await until(there).catch(async () => { const now = await state(); throw Error(`Treehouse: a click on ${x}, ${y} sends the courier to ${now.x}, ${now.y}`); });
    },
    press: text => evaluate(`[...document.querySelectorAll('#things button')].find(b => b.getAttribute('aria-label').includes('${text}')).click()`),
    /* The names of all games are on the page. They cover neither each other nor the arrow back to the website. */
    names: async where => {
      const found = await evaluate(`(() => {
        const box = ({left,top,right,bottom}) => [left,top,right,bottom], back = box(document.querySelector('#back').getBoundingClientRect());
        return {labels:window.treehouse.state.labels.map(({name,x,y,w,h}) => ({name, box:[x,y,x+w,y+h]})), back, page:[innerWidth,innerHeight],
          score:[...document.querySelectorAll('#score > div, #controls button')].filter(e => e.getClientRects().length).map(e => box(e.getBoundingClientRect())),
          shown:[...document.querySelectorAll('#things button')].filter(b => getComputedStyle(b).visibility === 'visible').length};
      })()`);
      const boxes = [...found.labels.map(item => item.box),found.back,...found.score], fail = text => { throw Error('Treehouse: ' + text + ' ' + where + ' ' + JSON.stringify(found)); };
      if (found.labels.length !== 11 || found.shown !== 11) fail('a name is missing');
      for (const [a,b,c,d] of boxes) if (a < -1 || b < -1 || c > found.page[0]+1 || d > found.page[1]+1) fail('a name is outside the page');
      boxes.forEach(([a,b,c,d],i) => boxes.slice(i+1).forEach(([e,f,g,h]) => { if (a < g-1 && e < c-1 && b < h-1 && f < d-1) fail('two names cover each other'); }));
    },
    /* Every pixel is new in each frame: nothing of the last one shines through. */
    painted: async where => {
      const left = await evaluate(`new Promise(done => requestAnimationFrame(() => {
        const canvas = document.querySelector('#world'), context = canvas.getContext('2d');
        context.fillStyle = '#ff00ff';
        context.fillRect(0,0,canvas.width,canvas.height);
        requestAnimationFrame(() => {
          const {data} = context.getImageData(0,0,canvas.width,canvas.height);
          let count = 0;
          for (let i=0; i<data.length; i+=4) if (data[i] === 255 && !data[i+1] && data[i+2] === 255) count++;
          done(count);
        });
      }))`);
      if (left) throw Error('Treehouse: ' + left + ' pixels are not painted ' + where);
    },
    name: async key => {
      const {x, y, w, h} = (await state()).labels.find(item => item.name === key);
      return [x+w/2,y+h/2];
    },
    playing: name => until(`window.treehouse.state.playing === '${name}'`).catch(async error => {
      const {x,y,vx,vy,route,near,playing} = await state();
      throw Error(error.message + ' ' + JSON.stringify({x,y,vx,vy,route,near,playing}));
    }),
    left: async () => {
      await until('!window.treehouse.state.playing');
      await wait(700);
    }
  };
}

/* A level with only a few bananas, and the way to fetch them with clicks or taps */
function hunting({send, evaluate, until, state}) {
  const only = async list => {
    const {identifier} = await send('Page.addScriptToEvaluateOnNewDocument',{source:`(() => { const real = window.fetch; window.fetch = async (...all) => {
      const answer = await real(...all);
      return String(all[0]).endsWith('level.json') ? new Response(JSON.stringify({...await answer.json(), bananas:${JSON.stringify(list)}})) : answer; }; })()`});
    return () => send('Page.removeScriptToEvaluateOnNewDocument',{identifier});
  };
  const shown = () => evaluate(`[...document.querySelectorAll('#score > div')].filter(e => e.getClientRects().length && getComputedStyle(e).visibility === 'visible').map(e => e.className).join()`);
  const fetchAll = async (list, tap) => {
    for (const [x,y] of list) {
      const {eaten} = await state();
      for (let i=0, last=null; i<40; i++) {
        const at = await evaluate(`window.treehouse.toPage(${x},${y})`);
        if (last && Math.hypot(at.x-last.x,at.y-last.y) < 1) break;
        last = at;
        await wait(100);
      }
      const at = await evaluate(`({...window.treehouse.toPage(${x},${y}), w:innerWidth, h:innerHeight})`);
      if (at.x < 1 || at.y < 1 || at.x > at.w-1 || at.y > at.h-1) throw Error(`Treehouse: the banana at ${x}, ${y} is outside the page`);
      await tap(at.x,at.y);
      await until(`window.treehouse.state.eaten > ${eaten}`);
    }
  };
  return {only, shown, fetchAll};
}

async function machines({open, evaluate, mouse, pointer, state, check, shot, shots, key, click, playing, left}, names) {
  const place = name => evaluate(`(() => { const {screen:[x,y,w,h]} = window.treehouse.level.games['${name}'], p = window.treehouse.toPage(x+w/2,y+h/2);
    return {...p, seen:p.x > 40 && p.x < innerWidth-40 && p.y > 40 && p.y < innerHeight-40}; })()`);
  await open(1280,720);
  for (const name of names) {
    let at = await place(name);
    for (let i=0; i<60 && !at.seen; i++) {
      const toward = (value, end) => value < 40 ? -50 : value > end-40 ? 50 : 1;
      await mouse('mouseWheel',640,360,{deltaX:toward(at.x,1280), deltaY:toward(at.y,720)});
      await wait(20);
      at = await place(name);
    }
    await wait(400);
    at = await place(name);
    check(at.seen,'the view reaches ' + name);
    const before = await state(), began = Date.now();
    const covering = before.labels.find(r => at.x >= r.x && at.x < r.x+r.w && at.y >= r.y && at.y < r.y+r.h);
    check(!covering || covering.name === name,covering?.name + ' covers the screen of ' + name);
    await pointer(at.x,at.y);
    await wait(1700);
    await shot('to-' + name);
    check((await state()).x !== before.x,'the courier runs to ' + name);
    await playing(name);
    if (shots) console.log(name,((Date.now()-began)/1000).toFixed(1) + ' s from the click to the machine');
    await wait(name === 'comomonos' ? 5000 : 3000);
    if (name === 'comomonos') {
      await shot('play-' + name);
      await click('#back');
    } else {
      check(await evaluate(`!q('#status').textContent && performance.getEntriesByType('resource').some(r => r.name.includes('/games/${name}/') && /\\.gb[ac]?$/.test(r.name))`),'loaded the cartridge for ' + name);
      await shot('title-' + name);
      await key('KeyX',true);
      await wait(150);
      await shot('press-' + name);
      await key('KeyX',false);
      await wait(1500);
      await shot('play-' + name);
      await key('Escape');
    }
    await left();
  }
}

const parts = {
  /* Drag, wheel, Shift with the arrows and the right stick look around. The courier stays. A step brings the view back. */
  async look({open, mouse, key, state, check, evaluate, shot, names}) {
    await open(1280,720);
    await shot('start');
    // Closer, so that there is something to look for
    for (let i=0; i<2; i++) {
      await evaluate(`dispatchEvent(new KeyboardEvent('keydown',{key:'+', bubbles:true}))`);
      await wait(100);
    }
    await wait(900);
    const first = await state();
    await mouse('mousePressed',900,300,{button:'left', clickCount:1});
    for (let i=1; i<=12; i++) await mouse('mouseMoved',900-i*50,300-i*8,{button:'left', buttons:1});
    await wait(150);
    await mouse('mouseReleased',300,204,{button:'left', clickCount:1});
    await wait(300);
    let now = await state();
    check(now.free && now.camera[0] > first.camera[0]+100,'a drag looks around');
    check(now.x === first.x && !now.route,'a drag does not send the courier');
    await key('ShiftLeft',true);
    await key('ArrowRight',true);
    await wait(900);
    await key('ArrowRight',false);
    await key('ShiftLeft',false);
    const further = await state();
    check(further.camera[0] > now.camera[0]+100 && further.x === first.x,'Shift and an arrow look around');
    await wait(500);
    await names('after a look around');
    await shot('looking');
    const pads = value => evaluate(`(() => { window.pads = ${JSON.stringify(value)}; Object.defineProperty(navigator,'getGamepads',{configurable:true, value:() => window.pads}); })()`);
    await pads([{connected:true, axes:[0,0,-1,0], buttons:[]}]);
    await wait(500);
    await pads([]);
    now = await state();
    check(now.camera[0] < further.camera[0]-60 && now.x === first.x,'the right stick looks around');
    await mouse('mouseWheel',640,360,{deltaX:-90, deltaY:50});
    await wait(200);
    const wheeled = await state();
    check(wheeled.camera[0] < now.camera[0]-10 && wheeled.camera[1] > now.camera[1]+5,'a trackpad looks around both ways');
    await key('ArrowRight',true);
    await wait(300);
    await key('ArrowRight',false);
    await wait(1800);
    now = await state();
    check(!now.free && now.x > first.x+20 && Math.abs(now.camera[0]-first.camera[0]) < 140,'a step brings the view back');
    // The left stick and the button of a controller move the courier.
    await pads([{connected:true, axes:[-1,0,0,0], buttons:[{pressed:true}]}]);
    await wait(250);
    const moved = await state();
    await pads([]);
    check(moved.x < now.x-10 && !moved.ground,'a controller runs and jumps');
  },
  /* A click sends the courier to each machine, also after looking for it. The keys play and Escape goes back. */
  machines: page => machines(page,['grimfish','grimgate-dx']),
  'more-machines': page => machines(page,['gritmoon','comomonos']),
  rooftops: page => machines(page,['catmouflage','gravebell']),
  underground: page => machines(page,['chop-chop-mf','ashgate-gb']),
  skyline: page => machines(page,['ashgate-gbc','gutshift','gbacity']),
  async flow({open, key, until, shot, state, check, touch, box, name, playing, left, click}) {
    await open(1280,720);
    await key('ArrowRight',true);
    await key('KeyC',true);
    await until('window.treehouse.state.hook >= 0');
    await shot('grapple');
    await until('window.treehouse.state.hook < 0 && window.treehouse.state.vy < 0');
    await key('KeyC',false);
    await key('ArrowRight',false);
    await open(390,844,3,true);
    const {x,y,width,height} = await box('#controls [data-action=dash]');
    const dash = [x+width/2,y+height/2];
    await touch('touchStart',dash);
    await touch('touchMove',[dash[0],dash[1]-45]);
    await touch('touchEnd');
    await until('window.treehouse.state.aim === -1 && window.treehouse.state.vy < 0');
    await touch('touchStart',dash);
    await touch('touchMove',[dash[0],dash[1]+20]);
    await touch('touchEnd');
    await until('window.treehouse.state.aim === 1 && window.treehouse.state.vy < 0');
    await shot('touch-bounce');
    const go = async game => {
      await touch('touchStart',await name(game));
      await touch('touchEnd');
      await until('window.treehouse.state.route');
    };
    await go('gbacity');
    await until('window.treehouse.state.vx !== 0');
    await touch('touchStart',dash);
    await touch('touchEnd');
    await until('!window.treehouse.state.route');
    check(!(await state()).playing,'a dash takes over an automatic trip');
    await go('grimgate-dx');
    await playing('grimgate-dx');
    await click('#back',true);
    await left();
  },
  async boosts({open, key, check, until, shot, state, evaluate, touch, box, names, press, playing, left, resize}) {
    await open(1280,720);
    await key('Space',true);
    await until('window.treehouse.state.vy < -1');
    await key('Space',false);
    await key('Space',true);
    await until('window.treehouse.state.doubled');
    await shot('double-jump');
    await key('Space',false);
    await key('KeyC');
    await until('window.treehouse.state.vx > 4');
    await shot('air-dash');
    await until('window.treehouse.state.ground');
    const pads = pressed => evaluate(`Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[{connected:true, axes:[-1,0], buttons:[{}, {pressed:${pressed}}]}]}) && true`);
    await pads(true);
    await until('window.treehouse.state.vx < -4');
    await pads(false);
    await open(390,844,3,true);
    const centre = async name => {
      const {x,y,width,height} = await box('#controls [data-action='+name+']');
      check(width >= 44 && height >= 44,'thumb target for ' + name);
      return [x+width/2,y+height/2];
    };
    const right = await centre('right'), dash = await centre('dash'), jump = await centre('jump');
    await touch('touchStart',right,jump);
    await until('window.treehouse.state.vx > 1 && !window.treehouse.state.ground');
    await touch('touchEnd');
    await wait(60);
    await touch('touchStart',jump);
    await until('window.treehouse.state.doubled');
    await touch('touchEnd');
    await touch('touchStart',dash);
    await until('window.treehouse.state.vx > 4');
    await touch('touchEnd');
    await until('window.treehouse.state.ground && !window.treehouse.state.vx');
    check((await state()).x > 1000,'a thumb dash carries the courier forward');
    await names('after a touch dash');
    await press('Catmouflage');
    await playing('catmouflage');
    await wait(2300);
    await shot('advance-tall');
    await resize(844,390,3,true);
    await wait(300);
    await shot('advance-wide');
    await key('Escape');
    await left();
  },
  /* Every game has its name on the page at every zoom. A click on a name sends the courier there. */
  async zoom({open, send, mouse, pointer, state, check, evaluate, shot, playing, key, left, names, painted, name:nameOf}) {
    const sign = async text => {
      await send('Input.dispatchKeyEvent',{type:'keyDown', key:text});
      await send('Input.dispatchKeyEvent',{type:'keyUp', key:text});
      await wait(450);
      let now = await state();
      // A busy computer draws fewer frames, so give the zoom up to three seconds to come to rest.
      for (let i=0; i<25 && now.zoom%1; i++) await wait(100), now = await state();
      check(now.zoom%1 === 0,'the zoom rests at whole pixels');
      return now;
    };
    for (const [name,...size] of [['1080p',1920,1080],['tablet',1180,820,2],['small',1280,720]]) {
      await open(...size);
      const first = await state();
      check(first.width > 900 && first.zoom*20/(size[2] || 1) >= 20,name + ' shows the tree with a clear view of the courier');
      await names(name + ' at first');
      for (let i=0; i<9; i++) await sign('-');
      const now = await state();
      check(now.zoom <= first.zoom && now.x === first.x && !now.free,'- shows more of the world and the courier stays');
      await names(name + ' from far away');
      await painted('from far away');
      await shot('far-' + name);
    }
    const near = await sign('+');
    check(near.zoom === 2,'+ goes closer');
    await shot('near-2');
    for (let i=0; i<6; i++) await sign('+');
    await names('from close by');
    await shot('near-most');
    for (let i=0; i<12 && (await state()).zoom > 2; i++) await sign('-');
    // The wheel zooms at the pointer.
    const under = () => evaluate('(() => { const a = window.treehouse.toPage(890,420); return [a.x,a.y]; })()');
    await wait(2000); // The view comes to rest first.
    const [x,y] = await under();
    await mouse('mouseWheel',x,y,{deltaX:0, deltaY:-120});
    await wait(600);
    const [x2,y2] = await under();
    check((await state()).zoom === 3 && Math.hypot(x-x2,y-y2) < 4,'the wheel zooms at the pointer');
    // A quick spin arrives as one event.
    await mouse('mouseWheel',x,y,{deltaX:0, deltaY:600});
    await wait(900);
    check((await state()).zoom === 1,'a quick spin reaches the widest view');
    await mouse('mouseWheel',x,y,{deltaX:0, deltaY:-240});
    await wait(600);
    check((await state()).zoom === 3,'two notches are two steps');
    // Two fingers on a trackpad arrive as a wheel with Ctrl.
    for (let i=0; i<14; i++) await mouse('mouseWheel',x,y,{deltaX:0, deltaY:11, modifiers:2});
    await wait(700);
    let now = await state();
    check(now.zoom === 1,'a trackpad zooms');
    await pointer(...await nameOf('gritmoon'));
    await wait(2500);
    await shot('far-on-the-way');
    now = await state();
    check(now.route && now.zoom === 1,'a click on a name sends the courier there');
    await playing('gritmoon');
    await key('Escape');
    await left();
    check((await state()).zoom === 1,'the zoom stays after a game');
  },
  /* The courier and the troop talk. A click on a monkey starts a talk, and later they talk by themselves. */
  async talk({open, evaluate, pointer, key, until, check, shot}) {
    await open(1920,1080);
    const unknown = await evaluate(`(async () => {
        const [{remarks,chatter,talks},{knows,measure}] = await Promise.all(['lines.js','letters.js'].map(name => import(new URL(name,location.href))));
        const all = [...Object.values(remarks).flat(), ...[...chatter,...Object.values(talks).flat()].flat().map(line => line[1])];
        return all.filter(text => !knows(text) || text.length > 90);
      })()`);
    check(!unknown.length,'every line has its letters and fits: ' + unknown.join(' | '));
    await until(`window.treehouse.state.talk?.who === 'courier'`);
    await wait(500);
    await shot('talk-arrive');
    const at = who => evaluate(`(() => { const [a,b,c,d] = window.treehouse.level.people['${who}'].box; return window.treehouse.toPage((a+c)/2,(b+d)/2); })()`);
    for (const who of ['lobo','kartones','dago','samu']) {
      const {x, y} = await at(who);
      await pointer(x,y);
      await until(`window.treehouse.state.talk?.who === '${who}'`);
      await wait(300);
      await shot('talk-' + who);
    }
    // Away from the troop nobody talks to the courier, but the troop goes on.
    await key('ArrowLeft',true);
    await wait(900);
    await key('ArrowLeft',false);
    await until(`!window.treehouse.state.talk`);
    // The pause is up to 18 seconds of the game, which runs slower while many browsers are open.
    const chatter = `window.treehouse.state.talk && window.treehouse.state.talk.who !== 'courier'`;
    await until(chatter).catch(() => until(chatter));
    await wait(300);
    await shot('talk-chatter');
  },
  /* Every sound is loud enough, not too loud, and ends. The world plays them, and M mutes them. */
  async sounds({open, evaluate, key, check, shots}) {
    await open(1280,720);
    const heard = await evaluate(`(async () => {
      const {createChip} = await import(new URL('sound.js',location.href)), list = {};
      const calls = {step:['wood'], 'step grass':['grass'], 'step stone':['stone'], jump:[], double:[], dash:[], land:['wood',5], rung:[true], banana:[], all:[], splash:[], abyss:[], spring:[true], kick:[], chute:[], cannon:[], grab:[], zip:[5], skid:[], scrape:[], boing:[1], chirp:[], plop:[], stroke:[], near:[], go:[], open:[], close:[], scurry:[]};
      for (const [name,options] of Object.entries(calls)) {
        const context = new OfflineAudioContext(1,44100*1.5,44100);
        createChip(context,context.destination)[name.split(' ')[0]](...options);
        const data = (await context.startRendering()).getChannelData(0);
        let peak = 0, end = 0, power = 0;
        data.forEach((value,i) => { peak = Math.max(peak,Math.abs(value)); power += value*value; if (Math.abs(value) > .002) end = i; });
        list[name] = [peak, end/44100, Math.sqrt(power/(end+1))];
      }
      return list;
    })()`);
    for (const [name,[peak,length,power]] of Object.entries(heard)) {
      if (shots) console.log(name.padEnd(12),'peak',peak.toFixed(3),'power',power.toFixed(3),(length*1000).toFixed(0) + ' ms');
      check(peak > .02 && peak < .8,name + ' has a good level');
      check(length > .02 && length < 1,name + ' is short');
    }
    await evaluate(`(() => { window.started = 0; for (const type of [OscillatorNode,AudioBufferSourceNode]) {
      const start = type.prototype.start; type.prototype.start = function(...all) { window.started++; return start.apply(this,all); }; }
      const gain = AudioParam.prototype.setTargetAtTime; AudioParam.prototype.setTargetAtTime = function(value,...all) { window.level = value; return gain.call(this,value,...all); }; })()`);
    const count = () => evaluate('window.started');
    await key('ArrowRight',true);
    await wait(700);
    await key('ArrowRight',false);
    const steps = await count();
    check(steps >= 6,'steps have a sound');
    await wait(300);
    const before = await count();
    await key('Space');
    await wait(900);
    check(await count() >= before+3,'a jump and a landing have a sound');
    await key('KeyM');
    check(await evaluate(`window.level === 0 && JSON.parse(localStorage.getItem('player/audio')).muted`),'M mutes');
    await key('KeyM');
    check(await evaluate(`window.level === 1 && !JSON.parse(localStorage.getItem('player/audio')).muted`),'M brings the sound back');
  },
  /* By hand into the lake. A click brings the courier to a cartridge without ever leaving the level. */
  async ways({open, press, playing, key, left, until, shot, check, evaluate}) {
    await open(1280,720);
    await press('Grimfish');
    await playing('grimfish');
    await key('Escape');
    await left();
    await key('ArrowLeft',true);
    await until('window.treehouse.state.swim');
    await wait(500);
    await shot('swim');
    await key('ArrowLeft',false);
    await press('Gutshift');
    await wait(1200);
    await shot('out-of-the-lake');
    await playing('gutshift');
    await key('Escape');
    await left();
    check(await evaluate(`location.pathname === '${url}' && !performance.getEntriesByType('resource').some(r => r.name.includes('/room2/'))`),'the 2D world is self-contained');
  },
  /* The moves that a click never makes: a vine, a line, a wall, the cannon and the parachute. */
  async moves({open, walk, steer, state, key, until, check, shot}) {
    await open(3200,1120);
    await walk(630,440);
    await steer(628,'vine >= 0');
    await key('ArrowRight',true);
    await wait(600);
    await shot('vine');
    check((await state()).vine >= 0,'the courier swings');
    await key('ArrowRight',false);
    await walk(570,330);
    await key('ArrowLeft',true);
    await until('window.treehouse.state.line >= 0');
    await key('ArrowLeft',false);
    await shot('line');
    await until('window.treehouse.state.ground');
    check((await state()).x < 300,'the line ends at the ship');
    await walk(200,578);
    await steer(256,'vx > 5',6); // release a little before the cannon to allow for momentum
    await wait(250);
    await shot('cannon');
    await until('window.treehouse.state.ground');
    check((await state()).x > 560,'the cannon shoots into the tree');
    await walk(720,222);
    // Jump straight up so the nearby zipline cannot catch the courier on the way down.
    await key('Space',true);
    await until('window.treehouse.state.vy < -1');
    await key('Space',false);
    await wait(70);
    await key('Space',true);
    await until('window.treehouse.state.doubled');
    await until('window.treehouse.state.glide > 20');
    await shot('parachute');
    check((await state()).vy < 1,'the parachute is slow');
    await key('Space',false);
    await walk(1709,600);
    await key('ArrowRight',true);
    await key('KeyC');
    await until('window.treehouse.state.stride > 0');
    await shot('wall-run');
    await until('window.treehouse.state.wall > 0');
    await shot('wall');
    await key('ArrowRight',false);
  },
  /* The world is a loop up and down too: through the pit, through the lake, up the rope of the tree, and out of the cave. */
  async joins({open, walk, steer, state, key, until, check, shot, evaluate}) {
    await open(3200,1120);
    const height = await evaluate('window.treehouse.level.height'), floors = async () => Math.floor((await state()).far[1]/height);
    await walk(1416,640);
    let floor = await floors();
    await key('ArrowRight',true);
    await until('!window.treehouse.state.ground');
    await wait(180);
    await key('ArrowRight',false);
    await until('window.treehouse.state.y > 780');
    await shot('pit');
    await until('window.treehouse.state.y < 300 || window.treehouse.state.ground');
    await wait(300);
    await shot('out-of-the-sky');
    check(await floors() === floor+1,'the pit leads to the sky');
    await until('window.treehouse.state.ground');
    // The tree and the tunnel
    await walk(931,113);
    floor = await floors();
    await key('ArrowUp',true);
    await until('window.treehouse.state.ladder >= 0');
    await wait(1500);
    await shot('rope');
    await until('window.treehouse.state.ground');
    await key('ArrowUp',false);
    check(await floors() === floor-1,'the rope of the tree leads up into the tunnel');
    await shot('tunnel');
    await walk(970,113);
    check(await floors() === floor,'and down again');
    // The cave and the moon
    await walk(1830,600);
    floor = await floors();
    await walk(1768,121);
    await shot('moon');
    const moon = await floors();
    await walk(1830,600);
    check(await floors() <= moon,'the moon and the cave are close');
    // Down through the hole in the lake, and back into it from above
    await walk(150,578);
    await key('ArrowLeft',true);
    await until('window.treehouse.state.swim');
    await until('window.treehouse.state.x < 90');
    await key('ArrowLeft',false);
    floor = await floors();
    await key('ArrowDown',true);
    await steer(51,'y > 800');
    await key('ArrowDown',false);
    await shot('under-the-lake');
    await until('window.treehouse.state.swim || window.treehouse.state.ground || window.treehouse.state.line >= 0');
    check(await floors() === floor+1,'the hole in the lake leads to the sky');
    await wait(300);
    await shot('back-in-the-lake');
  },
  /* The courier in the picture of the home page asks you in, and the arrow leads back. */
  async home({resize, go, evaluate, click, until, check, shot}) {
    for (const size of [[1366,768],[390,844,3,true],[320,568,2,true]]) {
      await resize(...size);
      await go('/');
      const {balloon, text, over} = await evaluate(`(() => {
        const a = document.querySelector('.invite'), b = a.firstElementChild.getBoundingClientRect(), h = document.querySelector('.hero h1 img').getBoundingClientRect();
        return {balloon:[b.left,b.top,b.right,b.bottom], text:a.textContent, over:b.left < h.right && h.left < b.right && b.top < h.bottom && h.top < b.bottom}; })()`);
      check(text === 'Come explore!' && balloon[0] >= 0 && balloon[2] <= size[0] && !over,'the balloon fits on a page of ' + size[0]);
      await shot('home-' + size[0]);
      // A screen reader may put the link in the middle. The picture and the wordmark must not move with it.
      const moved = await evaluate(`(() => {
        document.querySelector('.invite').scrollIntoView({block:'center', inline:'center', behavior:'instant'});
        const {scrollLeft, scrollTop} = document.querySelector('.hero');
        return scrollLeft || scrollTop; })()`);
      check(!moved,'the hero stays in place on a page of ' + size[0]);
    }
    check(await evaluate(`!/Meet the troop|Browse games/.test(document.body.textContent)`),'the old buttons are gone');
    await click('.invite span',true);
    await until('window.treehouse?.state.ground');
    await click('#back',true);
    await until(`location.pathname === '/'`);
  },
  /* The banana hunt, in a level with only a few bananas. A click or a tap fetches them. */
  async bananas(page) {
    const {open, evaluate, pointer, key, press, playing, click, left, until, state, check, shot, names} = page;
    const {only, shown, fetchAll} = hunting(page);
    const pit = [[976,678],[904,678],[1442,690]];
    const restore = await only(pit);
    await open(1600,1000);
    await evaluate(`dispatchEvent(new KeyboardEvent('keydown',{key:'-', bubbles:true}))`);
    await wait(600);
    check((await state()).hunt === null && await shown() === '','there is no clock before the first banana');
    await fetchAll(pit.slice(0,1),pointer);
    await wait(300);
    let now = await state();
    check(await shown() === 'clock' && now.hunt.steps > 5 && now.hunt.steps < 60,'the first banana starts the clock');
    await names('during the hunt');
    await shot('hunt');
    await press('Comomonos');
    await playing('comomonos');
    const paused = (await state()).hunt.steps;
    await wait(1000);
    check((await state()).hunt.steps === paused && await shown() === '','the clock waits while a game is open');
    await click('#back',true);
    await left();
    await fetchAll(pit.slice(1),pointer);
    const {steps} = (await state()).hunt;
    await until('window.treehouse.state.popup');
    await wait(200);
    now = await state();
    const text = await evaluate(`document.querySelector('#score .said').textContent`), tenths = Math.floor(steps/6);
    check(now.hunt.steps === steps && text === `3 bananas, ${Math.floor(tenths/600)}:${String(Math.floor(tenths/10)%60).padStart(2,'0')}.${tenths%10}`,'the last banana stops the clock, and the popup has the time: ' + text);
    check(await shown() === 'popup','the popup is there');
    await names('with the popup');
    await shot('hunt-popup');
    await until('window.treehouse.state.ground');
    const {x} = await state();
    await key('ArrowRight',true);
    await wait(500);
    await key('ArrowRight',false);
    check((await state()).x !== x && await shown() === 'popup','the courier can walk on with the popup');
    // Try again also ends the way that the courier is on.
    await press('Gritmoon');
    await until('window.treehouse.state.route');
    await click('#score button',true);
    await until('!window.treehouse.state.hunt && window.treehouse.state.ground');
    await wait(900);
    now = await state();
    check(!now.route && now.eaten === 0 && Math.abs(now.x-968) < 3 && Math.abs(now.y-490) < 3 && await shown() === '','Try again starts from the beginning');
    await shot('hunt-again');
    await restore();
  },
  /* The same with a finger, and at last with the keyboard */
  async 'phone-bananas'(page) {
    const {open, evaluate, touch, key, until, state, check, shot, names} = page, {only, fetchAll} = hunting(page);
    const near = [[976,678],[904,678]], tap = async (...at) => { await touch('touchStart',at); await touch('touchEnd'); };
    /* As far away as it goes. Every press needs its own frame. */
    const away = async () => {
      for (let i=0; i<8; i++) {
        await evaluate(`dispatchEvent(new KeyboardEvent('keydown',{key:'-', bubbles:true}))`);
        await wait(80);
      }
      await wait(700);
      check((await state()).zoom === 1,'the view is at its widest');
    };
    let restore = await only(near);
    await open(390,844,3,true);
    await wait(300);
    await fetchAll(near.slice(0,1),tap);
    await wait(300);
    await names('during the hunt on a phone');
    await shot('hunt-phone');
    await fetchAll(near.slice(1),tap);
    await until('window.treehouse.state.popup');
    await wait(200);
    await names('with the popup on a phone');
    await shot('hunt-phone-popup');
    await tap(...await evaluate(`(({x,y,width,height}) => [x+width/2,y+height/2])(document.querySelector('#score button').getBoundingClientRect())`));
    await until('!window.treehouse.state.hunt && !window.treehouse.state.eaten');
    await wait(900);
    await fetchAll(near,tap);
    await until('window.treehouse.state.popup');
    await key('Enter');
    await until('!window.treehouse.state.hunt && !window.treehouse.state.eaten');
    await restore();
    // From far away a finger has a lot of room around a machine. The banana beside it still counts.
    const beside = [[1770,96],[335,574]];
    restore = await only([[976,678],...beside]);
    for (const [i,place] of beside.entries()) {
      await open(844,390,3,true);
      await away();
      await fetchAll([place],tap);
      check(!(await state()).playing,'a tap on a banana beside a machine fetches the banana ' + i);
    }
    await restore();
    for (const [name,...size] of [['small',320,568,2,true],['wide',844,390,3,true]]) {
      restore = await only(near.slice(0,1));
      await open(...size);
      await wait(300);
      await away();
      await fetchAll(near.slice(0,1),tap);
      await until('window.treehouse.state.popup');
      await wait(200);
      await names('with the popup on a phone: ' + name);
      // The words of the courier are free too, here below the courier.
      const covered = await evaluate(`(() => { const {talk, labels, score, width} = window.treehouse.state, k = innerWidth/width, r = talk.rect;
        return [...labels,score].filter(l => l.x < (r.x+r.w)*k-1 && r.x*k+1 < l.x+l.w && l.y < (r.y+r.h)*k-1 && r.y*k+1 < l.y+l.h).map(l => l.name || 'popup').join(); })()`);
      check(!covered,`nothing covers the last words on a phone: ${name}, ${covered}`);
      await shot('hunt-' + name);
      await restore();
    }
  },
  /* The world goes on for ever: after a whole round everything is there again, and a click still works. */
  async endless({open, mouse, evaluate, state, check, shot, pointer, playing, names, painted}) {
    await open(1280,720);
    const first = await state();
    for (let i=0; i<36; i++) {
      await mouse('mouseWheel',640,360,{deltaX:-105, deltaY:7});
      await wait(20);
    }
    await wait(200);
    let now = await state();
    const {width, height} = await evaluate('(({width,height}) => ({width,height}))(window.treehouse.level)');
    check(first.camera[0]-now.camera[0] > width,'the view goes round the world');
    await shot('round');
    for (let i=0; i<40; i++) {
      await mouse('mouseWheel',640,360,{deltaX:3, deltaY:-65});
      await wait(20);
      if (i % 8 === 0) await names('on the way up');
      if (i % 4 === 0) await painted('on the way up');
    }
    await wait(300);
    check(now.camera[1]-(await state()).camera[1] > height,'the view goes over the top');
    await names('after a round to the top');
    await shot('round-up');
    const at = await evaluate(`(() => { const {x,y} = window.treehouse.level.games.grimfish; return window.treehouse.toPage(x,y-25); })()`);
    check(Math.abs(at.x-640) <= width/2 && Math.abs(at.y-360) <= height/2,'there is always a copy close to the view');
    for (let i=0, place=at; i<40 && (place.x < 60 || place.x > 1220 || place.y < 60 || place.y > 660); i++) {
      await mouse('mouseWheel',640,360,{deltaX:place.x < 60 ? -45 : place.x > 1220 ? 45 : 1, deltaY:place.y < 60 ? -45 : place.y > 660 ? 45 : 1});
      await wait(30);
      place = await evaluate(`(() => { const {x,y} = window.treehouse.level.games.grimfish; return window.treehouse.toPage(x,y-25); })()`);
      Object.assign(at,place);
    }
    await pointer(at.x,at.y);
    await playing('grimfish');
  },
  /* A phone: a tap goes there, a swipe looks around, the buttons of the machine work with fingers. */
  async phone({open, send, resize, state, touch, check, shot, shots, press, playing, left, click, evaluate, names, painted, name}) {
    // A small phone shows every name too.
    await open(360,740,3,true);
    await names('on a small phone');
    for (let i=0; i<8; i++) {
      await send('Input.dispatchKeyEvent',{type:'keyDown', key:'-', autoRepeat:i > 0});
      await wait(60);
    }
    await wait(900);
    await names('on a small phone from far away');
    await shot('phone-small');
    await open(390,844,3,true);
    await wait(300);
    await shot('phone');
    const start = await state();
    await touch('touchStart',[330,500]);
    for (let i=1; i<=10; i++) await touch('touchMove',[330-i*28,500]);
    await touch('touchEnd');
    await wait(500);
    let now = await state();
    check(now.camera[0] > start.camera[0]+40 && now.x === start.x,'a swipe looks around');
    await touch('touchStart',[195,520]);
    await touch('touchEnd');
    for (let i=0; i<30 && now.x <= start.x+20; i++) await wait(100), now = await state();
    check(now.x > start.x+20,'a tap sends the courier');
    await wait(1500);
    // Two fingers zoom out, and a tap on a name goes there.
    await touch('touchStart',[120,420],[270,420]);
    for (let i=1; i<=12; i++) await touch('touchMove',[120+i*5.5,420],[270-i*5.5,420]);
    await shot('phone-pinch');
    await touch('touchEnd');
    await wait(500);
    now = await state();
    check(now.zoom === 1,'two fingers reach the widest view');
    await names('after two fingers');
    await painted('on a phone');
    await shot('phone-far');
    await touch('touchStart',await name('grimgate-dx'));
    await touch('touchEnd');
    await playing('grimgate-dx');
    await wait(3000);
    await touch('touchStart',[115,650]);
    await wait(200);
    await shot('phone-play');
    await touch('touchEnd');
    await click('#back',true);
    await left();
    await resize(844,390,3,true);
    await wait(500);
    await names('on a phone on its side');
    await shot('phone-wide');
    await press('Comomonos');
    await playing('comomonos');
    await wait(4000);
    await shot('phone-wide-comomonos');
    await resize(390,844,3,true);
    await wait(600);
    await shot('phone-comomonos');
    await click('#back',true);
    await left();
    const cost = await evaluate(`new Promise(done => { let frames = 0; const began = performance.now(); requestAnimationFrame(function next() { if (++frames < 60) requestAnimationFrame(next); else done((performance.now()-began)/60); }); })`);
    if (shots) console.log('phone: ' + cost.toFixed(1) + ' ms per frame');
  }
};

export async function checkTreehouse(page) {
  for (const part of Object.values(parts)) await part(tools(page));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {withBrowser} = await import('../../verify-comomonos-site/scripts/browser.mjs');
  const [shots, ...names] = process.argv.slice(2);
  const results = await Promise.allSettled((names.length ? names : Object.keys(parts)).map(async name => {
    await withBrowser(page => parts[name](tools(page,shots)));
    console.log('Checked the treehouse: ' + name);
  }));
  const failed = results.filter(result => result.reason);
  for (const {reason} of failed) console.error(reason);
  process.exit(failed.length ? 1 : 0);
}
