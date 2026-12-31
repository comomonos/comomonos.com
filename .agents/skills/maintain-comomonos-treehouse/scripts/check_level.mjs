// Plays the way between every two places of the treehouse without a browser: node check_level.mjs [folder] [-v]
// It also plays the moves that only a player makes: walls, vines, lines, springs, water and the parachute.
import {readFileSync} from 'node:fs';
import {pathToFileURL, fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {availableParallelism} from 'node:os';
import assert from 'node:assert/strict';

const given = process.argv.slice(2).find(word => word[0] !== '-');
const folder = new URL('../../../../games/comomonos/treehouse/',import.meta.url), art = given ? pathToFileURL(given + '/') : new URL('art/',folder);
// The site has no package.json, so Node reads its modules from data addresses.
const source = name => readFileSync(new URL(name,folder),'utf8');
const address = text => 'data:text/javascript,' + encodeURIComponent(text);
const {createLevel} = await import(address(source('level.js'))), {createBody, step} = await import(address(source('body.js')));
const {calm, findRoute} = await import(address(source('route.js').replace("'./body.js'",JSON.stringify(address(source('body.js'))))));
const level = createLevel(JSON.parse(readFileSync(new URL('level.json',art),'utf8')));
const loud = process.argv.includes('-v'), rest = {x:0, up:false, down:false, jump:false, dash:false};

// Exact input sequences for the moves that are easy to miss in a random walk.
function checkMoves() {
  const body = createBody([2450,600]);  // open air above the highway
  const play = (steps, keys = {}) => {
    for (let i=0; i<steps; i++) step(level,body,{...rest, ...keys});
  };
  play(4,{x:1, dash:true});
  assert.ok(body.dash && body.vx > 7 && body.ground,'the dash starts immediately');
  play(1,{x:1, jump:true});
  assert.ok(!body.dash && body.vx > 4 && body.vy < -4,'the takeoff carries dash speed');
  play(12,{jump:true});
  play(1);
  play(1,{x:-1, jump:true});
  assert.ok(body.doubled && body.vy < -4 && body.vx < 0,'the second jump can reverse direction');
  play(35,{jump:true});
  assert.ok(body.glide && body.vy < 1,'holding the second jump opens the chute');
  play(1);
  play(1,{x:-1, dash:true});
  assert.ok(body.dash && !body.glide && body.vy === 0,'an air dash cancels the glide');
  play(1);
  play(1,{dash:true, x:1});
  assert.ok(body.dash && body.vx > 7 && !body.ground,'the next press dashes again without a wait');
  play(1,{jump:true});
  assert.ok(body.vy < -4,'the next press jumps again in the air');
  play(90);
  assert.ok(body.ground && !body.glide,'the chute folds up on landing');

  Object.assign(body,createBody([1709,600]));
  play(12,{x:1,dash:true});
  assert.ok(body.stride && body.y < 570 && body.x < 1734,'run up the cliff without going through it');
  play(1,{x:1,jump:true});
  assert.ok(!body.stride && body.vx < -3 && body.vy < -4,'kick away from a wall run');
  Object.assign(body,createBody([336,994]));
  play(21,{x:1,jump:true});
  assert.equal(body.trick,'crest');
  play(1,{x:1,jump:true});
  assert.ok(body.trick === 'vault' && body.x > 370 && body.y < 904 && body.vx > 5,'vault over the lip of the crypt');

  Object.assign(body,createBody([2420,530]),{ground:false, vy:3, vx:3});
  play(20,{x:1});
  assert.ok(body.roll && body.vx > 5,'a running landing rolls');
  play(1,{x:1,jump:true});
  assert.ok(body.trick === 'slide' && body.vx > 7 && body.vy < -3,'jump out of the roll');
  play(1,{x:1,up:true,dash:true});
  assert.ok(body.vx > 5 && body.vy < -5,'diagonal dash');
  play(1,{down:true,dash:true,fresh:new Set(['dash'])});
  assert.ok(body.diving && !body.vx && body.vy > 7,'aim again with no cooldown');
  play(3);
  assert.ok(!body.diving && body.vy < -4,'dive rebounds automatically');

  Object.assign(body,createBody([380,276]));
  play(17,{x:1,dash:true});
  assert.ok(body.hook >= 0,'catch a grapple ring from the museum');
  play(19,{x:1,dash:true});
  assert.ok(body.hook < 0 && body.vx > 6 && body.vy < -3,'swing clear and launch without a second button');
  Object.assign(body,createBody([628,409]),{ground:false});
  play(5);
  assert.ok(body.vine >= 0);
  play(1,{x:1,dash:true});
  assert.ok(body.trick === 'sling' && body.vx > 7,'slingshot from a vine');
  Object.assign(body,createBody([2360,422]));
  play(10,{x:1});
  assert.ok(body.grind && body.vx > 6,'grind the city rail');
  play(1,{x:1,jump:true});
  assert.ok(!body.grind && body.vx > 6 && body.vy < 0,'jump from the rail at speed');
  Object.assign(body,createBody([330,625]),{ground:false});
  play(1,{x:1,dash:true});
  assert.ok(body.trick === 'skip' && body.vy < -3,'skip across water');
  Object.assign(body,createBody([700,562]),{ground:false,vy:4});
  play(5,{jump:true});
  assert.ok(body.trick === 'perfect' && body.vy < -10,'time the spring boost');

  // A repeated destination should get different choreography within the same time budget.
  const {x,y} = level.games['grimgate-dx'];
  const near = b => b.ground && Math.abs(level.away(b.x,x)) <= 7 && Math.abs(level.awayY(b.y,y)) <= 6;
  const ways = new Set();
  for (const style of [0,1,2]) {
    Object.assign(body,createBody(level.start));
    const search = findRoute(level,body,{x,y,near,style});
    let result;
    do result = search.next(); while (!result.done);
    const moves = [];
    for (const input of result.value.inputs) {
      step(level,body,input);
      if (body.trick) moves.push(body.trick);
    }
    assert.ok(near(body) && !body.vx && result.value.inputs.length < 180,'quick arrival at Grimgate DX');
    ways.add(moves.join(' '));
  }
  assert.ok(ways.size >= 2,'repeat trips vary the moves');
}

/* ---- The ways of a click. Several processes share them. */
const part = process.argv.find(word => word.startsWith('--part='))?.slice(7).split('/').map(Number);
const places = {start:level.start, ship:[150,578], mast:[196,318], seabed:null, bank:[520,600], left:[600,330], lookout:[930,113], right:[1430,335],
  branch:[1300,440], island:[1416,640], tower:[1680,456], cliff:[1800,470], cave:[1815,600], cloud:[1622,258], high:[1850,928], tunnel:[1000,690],
  express:[3050,806], train:[2670,422], belfry:[2994,403],
  ...Object.fromEntries(Object.entries(level.games).map(([name,{x,y}]) => [name,[x,y]]))};
delete places.seabed;
let routes = 0, slowest = 0, longest = 0;
const failed = [];
if (part) for (const [from, a] of Object.entries(places).filter((_,i) => i % part[1] === part[0])) for (const [to, [x,y]] of Object.entries(places)) {
  if (from === to) continue;
  const body = createBody(a), near = other => other.ground && Math.abs(level.away(other.x,x)) <= 7 && Math.abs(level.awayY(other.y,y)) <= 6;
  for (let i=0; i<30; i++) step(level,body,rest);
  const began = performance.now(), search = findRoute(level,body,{x, y, near, style:routes%3});
  let result;
  do result = search.next(); while (!result.done);
  const time = performance.now()-began, seconds = result.value.inputs.length/60;
  slowest = Math.max(slowest,time);
  longest = Math.max(longest,seconds);
  // The same input on the same body must end at the same place.
  for (const input of result.value.inputs) step(level,body,input);
  routes++;
  if (!result.value.arrived || !near(body) || body.vx) failed.push(`${from} to ${to} ends at ${Math.round(body.x)}, ${Math.round(body.y)}`);
  if (loud) console.log(from,'to',to,seconds.toFixed(1) + ' s, found in ' + time.toFixed(0) + ' ms');
}
/* ---- The bananas. A click on any of them fetches it, also from the place where the last one was, so a hunt with the mouse or
   a finger can always come to its end. And the courier comes to rest after every cap. */
const settle = (body, where) => {
  let waits = 0, input;
  while ((input = calm(body,waits))) {
    if (++waits > 1200) throw Error('The courier never comes to rest ' + where);
    step(level,body,input);
  }
};
let hunted = 0, hunt = 0;
if (part) {
  const body = createBody(level.start), mine = level.bananas.filter((_,i) => i % part[1] === part[0]);
  while (mine.length) {
    const far = ([x,y]) => Math.hypot(level.away(body.x,x),level.awayY(body.y,y));
    const [x,y] = mine.sort((a,b) => far(a)-far(b)).shift();
    const search = findRoute(level,body,{x, y:y+10, air:true, near:other => level.takes(other,{x, y})}), began = performance.now();
    let result;
    do result = search.next(); while (!result.done);
    hunt = Math.max(hunt,performance.now()-began);
    for (const input of result.value.inputs) step(level,body,input);
    if (!level.takes(body,{x, y})) failed.push(`the banana at ${x}, ${y}`);
    settle(body,`after the banana at ${x}, ${y}`);
    hunted++;
  }
  level.springs.forEach(({x, y},i) => {
    if (i % part[1] === part[0]) settle(Object.assign(createBody([x,y-30]),{ground:false}),`over the spring at ${x}, ${y}`);
  });
}
/* ---- The moves of a player: random keys for half an hour. The courier never ends up in a wall, and everything works. */
if (part) {
  let seed = part[0]*7717+12345, keys = rest, stuck = 0;
  const random = () => (seed = (seed*48271) % 2147483647)/2147483647, used = new Set(), body = createBody(level.start);
  // At the end the player starts again and again at places in the sky, where a fall is soon over.
  const sky = [[931,850],[1236,936],[660,950],[1850,928],[3050,806],[2770,172]];
  for (let i=0; i<170000; i++) {
    if (i > 110000 && i % 300 === 0) {
      Object.assign(body,createBody(sky[i/300 % sky.length]));
      if (i/300 % sky.length === 0) Object.assign(body,{ground:false, ladder:level.ladderAt(931,850,false)});
    }
    if (random() < .07) keys = {x:[-1,0,1][Math.floor(random()*3)], up:random() < .25, down:random() < .12, jump:random() < .5, dash:random() < .18};
    const {x, y} = body;
    step(level,body,keys);
    const where = `at ${level.home(body.x).toFixed(1)}, ${level.homeY(body.y).toFixed(1)} after ${i} steps from ${x.toFixed(1)}, ${y.toFixed(1)}`;
    if (!Number.isFinite(body.x+body.y+body.vx+body.vy)) throw Error('The courier leaves the world ' + where);
    stuck = level.wall(Math.floor(body.x),Math.floor(body.y)-8) ? stuck+1 : 0;
    if (stuck > 1) throw Error('The courier is in a wall ' + where);
    if (Math.floor(y/level.height) < Math.floor(body.y/level.height)) used.add('down');
    if (Math.floor(y/level.height) > Math.floor(body.y/level.height)) used.add('up');
    if (body.vine >= 0) used.add('vine ' + body.vine);
    if (body.line >= 0) used.add('line ' + body.line);
    if (body.sprung >= 0) used.add('spring ' + body.sprung);
    for (const name of ['swim','wall','glide','doubled','dash','stride']) if (body[name]) used.add(name);
  }
  globalThis.used = [...used];
}
if (part) {
  if (failed.length) throw Error('No way through the treehouse:\n' + failed.join('\n'));
  console.log(JSON.stringify({routes, longest, slowest, hunted, hunt, used:globalThis.used}));
  process.exit();
}
checkMoves();
const count = Math.min(6,Math.max(1,availableParallelism()-2));
const parts = await Promise.all(Array.from({length:count},(_,i) => new Promise((resolve, reject) => {
  const child = spawn(process.execPath,[fileURLToPath(import.meta.url),...process.argv.slice(2),`--part=${i}/${count}`],{stdio:['ignore','pipe','inherit']});
  let text = '';
  child.stdout.on('data',data => { text += data; });
  child.on('close',code => {
    const lines = text.trim().split('\n'), last = lines.pop();
    if (lines.length) console.log(lines.join('\n'));
    if (code || !last) reject(Error('No result from part ' + i + ' of the level check'));
    else resolve(JSON.parse(last));
  });
})));
const used = new Set(parts.flatMap(item => item.used)), missing = [...['swim','wall','glide','doubled','dash','stride','up','down'],
  ...['vine','line','spring'].flatMap(kind => level[kind + 's'].map((_,i) => kind + ' ' + i))].filter(name => !used.has(name));
if (missing.length) throw Error('Nobody got to: ' + missing.join(', '));
const fetched = parts.reduce((sum,item) => sum+item.hunted,0);
if (fetched !== level.bananas.length) throw Error('Somebody forgot a banana');
const most = name => Math.max(...parts.map(item => item[name]));
console.log(`Played ${parts.reduce((sum,item) => sum+item.routes,0)} ways through the treehouse. The longest takes ${most('longest').toFixed(1)} s, the slowest search ${most('slowest').toFixed(0)} ms`);
console.log(`Fetched ${fetched} bananas. The slowest search took ${most('hunt').toFixed(0)} ms`);
