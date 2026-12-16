import { camera, paint, band } from './poly.js';

const dark = '#1c1832';
const pale = '#eee9fb';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function rect(x, y, w, h, cut = 0) {
  if (!cut) return [[x,y], [x+w,y], [x+w,y+h], [x,y+h]];
  return [[x+cut,y], [x+w-cut,y], [x+w,y+cut], [x+w,y+h-cut],
    [x+w-cut,y+h], [x+cut,y+h], [x,y+h-cut], [x,y+cut]];
}

function disc(x, y, r) {
  return Array.from({length: 12}, (_, i) =>
    [x + r * Math.cos(i * Math.PI / 6), y + r * Math.sin(i * Math.PI / 6)]);
}

function at(path, z) {
  return path.map(([x,y]) => [x,y,z]);
}

// Bevel the front by offsetting each corner along the adjacent edge normals.
function inset(path, size) {
  function normal([ax,ay], [bx,by]) {
    const d = Math.hypot(bx - ax, by - ay);
    return [(ay - by) / d, (bx - ax) / d];
  }
  return path.map((p, i) => {
    const [u,v] = normal(path[(i + path.length - 1) % path.length], p);
    const [s,t] = normal(p, path[(i + 1) % path.length]);
    const d = size / (1 + u*s + v*t);
    return [p[0] + (u+s)*d, p[1] + (v+t)*d];
  });
}

function build(type, shell) {
  // Build back to front. The viewer stays within a narrow cone above the face.
  const layers = [];
  function face(points, color) { layers.push({points, color}); }
  function sides(a, b, color) { band(a,b).forEach(points => face(points,color)); }
  function solid(path, color, back, front, bevel = 0) {
    const edge = at(path, front - bevel);
    if (back < front - bevel) sides(at(path, back), edge, color);
    const cap = bevel ? at(inset(path, bevel), front) : edge;
    if (bevel) sides(edge, cap, color);
    face(cap, color);
  }
  function stripe(x,y,w,h,z,color) { face(at(rect(x,y,w,h),z),color); }
  function label(text,x,y,z,size,color=dark) { layers.push({text,x,y,z,size,color}); }
  function casework(path) {
    solid(path, shell, -14, -8, .8);
    solid(path, dark, -8, -7.3);
    solid(path, shell, -7.3, 0, 1.8);
  }
  function lcd(x,y,w,h,z = 0) {
    sides(at(rect(x-1,y-1,w+2,h+2), z+1.2), at(rect(x,y,w,h),z), '#373044');
    stripe(x-.3,y-.3,w+.6,h+.6,z,'#090618');
    layers.push({screen: true, x, y, z, w, h});
  }
  function pad(x,y) {
    const path = [[7,0],[15,0],[15,7],[22,7],[22,15],[15,15],[15,22],[7,22],[7,15],[0,15],[0,7],[7,7]];
    solid(disc(x+11,y+11,12.8), '#19152b', 0,.3);
    solid(path.map(([u,v]) => [u+x,v+y]), '#4e4b61', .3,4,1);
    solid(disc(x+11,y+11,2.4), '#211c32', 4,4);
    for (const [u,v] of [[11,4],[4,11],[18,11],[11,18]]) {
      stripe(x+u-1,y+v-.5,2,1,4,'#86819a');
    }
  }
  function key(x,y,color,letter,r=5.5) {
    solid(disc(x,y,r+1),dark,0,.4);
    solid(disc(x,y,r),color,.4,4,.9);
    label(letter,x,y+1.35,4,3.8,pale);
  }
  function light(x,y) {
    solid(disc(x,y,1.8),dark,1.2,1.4);
    solid(disc(x,y,1.35),'#ff3457',1.4,1.8);
    stripe(x-.8,y-.9,1,1,1.8,'#ffec99');
  }

  if (type === 'pc') {
    // Desktop case, floppy drives and a monitor with a deep tapered back.
    const beige = '#e9dfc4';
    const trim = '#938482';
    solid(rect(6,85,100,20,1), '#cfc2ae', -31, 1, 1);
    solid(rect(11,89,22,10,1),trim,1,1.9,.45);
    stripe(12,90,20,7.8,1.9,'#574d58');
    label('386',22,96,1.9,6.4,'#fff6d5');
    solid(rect(37,89,7,7),trim,1,2,.6);
    solid(rect(38,90,5,5),'#d14751',2,3,.6);
    for (const y of [89,95]) {
      stripe(48,y+1,6,2,1,y === 89 ? '#ffb448' : '#655e71');
      solid(rect(57,y,42,5),trim,1,1.5,.4);
      stripe(59,y+1,38,2,1.5,'#433c49');
      stripe(91,y+1,4,2,1.5,beige);
    }
    solid(rect(26,79,60,7),trim,-17,-2,1);
    const monitor = rect(8,1,96,81,3);
    sides(at(rect(22,15,68,53,3),-35), at(monitor,-10), '#d2c4ac');
    solid(monitor,beige,-10,0,1.9);
    sides(at(rect(12,6,88,68),0),at(rect(15,9,82,62),-2),trim);
    lcd(16,10,80,60,-3.2);
    stripe(16,75,14,2,0,trim);
    stripe(16,75,3,2,0,'#e73865');
    stripe(19,75,3,2,0,'#835dda');
    for(let i=0;i<7;i++) stripe(62+3*i,75,2,2,0,trim);
    stripe(85,74,3,3,0,'#73ca59');
    solid(rect(91,74,6,4),beige,0,1,.6);
    // Keyboard and wired mouse.
    stripe(34,105,1,6,1,trim);
    stripe(90,105,1,3,1,trim);
    stripe(90,107,7,1,1,trim);
    stripe(96,107,1,5,1,trim);
    solid([[14,108],[82,108],[86,124],[10,124]],beige,-2,3,1);
    for (let row=0; row<4; row++) {
      for (let k=0; k<16; k++) {
        const space = row === 3 && k >= 3 && k < 9;
        if (!space || k === 3) {
          solid(rect(16-row*.7+k*4+(k>12 ? 2 : 0),110+row*3.1,space ? 23 : 3.2,2.4),
            k > 12 ? '#a79c94' : '#c5b9aa',3,4,.4);
        }
      }
    }
    solid(rect(91,110,12,14,2),beige,-1,4,1.5);
    stripe(92,115,10,.5,4,trim);
    stripe(96.5,111,.5,4,4,trim);
  } else if (type === 'advance') {
    for(const x of [9,104]) solid(rect(x,21,35,13,4),'#d1caea',-10,-2,1.6);
    casework([[39,18],[109,18],[120,21],[123,27],[138,28],[145,36],[148,48],[148,79],
      [144,93],[135,100],[107,105],[87,107],[61,107],[41,105],[13,100],[4,93],
      [0,79],[0,48],[3,36],[10,28],[25,27],[28,21]]);
    solid([[42,22],[106,22],[121,26],[122,91],[115,96],[95,99],[53,99],[33,96],[26,91],[27,26]],
      '#211b32',0,1.2,.7);
    lcd(29,31,90,60);
    label('GAME BOY ADVANCE',74,96,1.2,4.7,pale);
    pad(4,44);
    key(127.5,61,'#9891b0','B',4.4);
    key(139,53,'#9891b0','A',4.4);
    for (const y of [72,82]) solid(disc(15,y,2.8), '#e0dae4',0,1.8,.7);
    for (let i=0;i<4;i++) stripe(125+4*i,76-i*1.6,1.8,8,0,'#612c50');
    light(129,36);
  } else {
    const classic = type === 'classic';
    if (classic) {
      casework([[15,1],[97,1],[100,4],[100,108],[97,116],[90,122],[83,125],[15,125],[12,122],[12,4]]);
      stripe(12,6,88,.8,0,'#62607c');
      for (const x of [20,90]) stripe(x,1,1,5,0,'#62607c');
      stripe(25,3,12,1,0,'#645c78');
      solid([[19,9],[93,9],[95,11],[95,68],[93,73],[89,76],[19,76],[17,74],[17,11]],'#58566c',0,1.2,.8);
      for(const x of [20,78]) {
        stripe(x,10.5,x === 20 ? 33 : 14,.8,1.2,'#d05d98');
        stripe(x,11.5,x === 20 ? 33 : 14,.8,1.2,'#272456');
      }
      label('GAME BOY',35,82,0,5.2,'#373174');
      for(let i=0;i<5;i++) stripe(74+i*4,114-i*2,2,6,0,'#413855');
      stripe(51,122,10,3,0,'#5e546b');
    } else {
      casework([[20,0],[92,0],[98,4],[100,9],[100,105],[97,113],[89,119],[73,123],
        [56,125],[39,123],[23,119],[15,113],[12,105],[12,9],[14,4]]);
      solid([[22,5],[90,5],[94,9],[94,71],[90,76],[72,79],[40,79],[22,76],[18,71],[18,9]],
        '#1c192b',0,1.2,.7);
      label('GAME BOY',46,75,1.2,5.3,pale);
      const ink = ['#ff5d94','#b58dff','#83ff83','#ffde3d','#59c4ff'];
      [...'COLOR'].forEach((letter,i) => label(letter,63+4*i,75,1.2,5.3,ink[i]));
      for (let i=0;i<3;i++) for (let j=0;j<3;j++)
        solid(disc(80+4*i+1.5*j,107+3.4*j-i*1.2,1),dark,0,0);
    }
    lcd(26,14,60,54);
    light(21,29);
    pad(21,88);
    key(75,99,classic?'#b51559':'#444055','B');
    key(90,92,classic?'#b51559':'#444055','A');
    for (const x of [49,63]) {
      solid(rect(x-5,109,10,4,1.3),'#544966',0,2,.75);
      label(x===49?'SELECT':'START',x,117,0,2.7,'#322449');
    }
  }
  return layers;
}

// Draw in the local coordinates of the recessed panel. The art and the prompt
// share the exact same projection as the corners of the bezel.
function display(ctx, {w,h}, cover, showPlay) {
  const image = cover.querySelector('img');
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const sw = w / scale, sh = h / scale;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, (image.naturalWidth-sw)/2, (image.naturalHeight-sh)/2, sw, sh, 0, 0, w, h);
  ctx.textAlign = 'center';
  const dmg = cover.classList.contains('dmg');
  if (cover.classList.contains('ashgate')) {
    const title = cover.querySelector('span').textContent.toUpperCase();
    ctx.font = '12px "Jersey 10", monospace';
    ctx.fillStyle = dmg ? '#666666' : '#ce4d42';
    ctx.fillText(title, w/2, 11, w-5);
    ctx.fillStyle = dmg ? '#ffffff' : '#ffde84';
    ctx.fillText(title, w/2, 10, w-5);
  }
  if (dmg || cover.classList.contains('sand')) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = dmg ? '#c1e385' : '#f8d18b';
    ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (!showPlay) return;
  ctx.fillStyle = '#09052370';
  ctx.fillRect(0,0,w,h);
  ctx.translate(w/2, h*.56);
  function button(color, x, y, width, height) {
    ctx.fillStyle = color;
    ctx.fillRect(x+2, y, width-4, height);
    ctx.fillRect(x, y+2, width, height-4);
  }
  button('#100c27', -20,-10,40,21);
  button('#dc771d', -19,-9,38,19);
  button('#ffdf53', -19,-9,38,17);
  ctx.fillStyle = '#fff396';
  ctx.fillRect(-17,-9,34,1);
  ctx.fillStyle = '#22142e';
  ctx.beginPath();
  ctx.moveTo(-14,-4);
  ctx.lineTo(-8,-.5);
  ctx.lineTo(-14,3);
  ctx.fill();
  ctx.font = '14px "Jersey 10", monospace';
  ctx.fillText('Play',4,3.8,21);
}

async function mount(device) {
  const card = device.closest('.game');
  const cover = device.querySelector('.cover');
  try {
    await cover.querySelector('img').decode();
  } catch {
    return; // Keep the linked SVG fallback if the art fails to load.
  }
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const sizes = {pc:[102,56], classic:[90,56], color:[90,56], advance:[150,74]};
  const type = Object.keys(sizes).find(name => device.classList.contains(name));
  const [width,cx] = sizes[type];
  const margin = 12;
  const height = 126;
  canvas.width = (width + margin * 2) * 5;
  canvas.height = (height + margin * 2) * 5;
  canvas.style.width = (100 + 200 * margin / width) + '%';
  canvas.style.height = (100 + 200 * margin / height) + '%';

  const side = card.matches(':nth-child(odd)') ? 1 : -1;
  const restYaw = side * .28;
  const restPitch = -.16;
  let yaw = restYaw, pitch = restPitch, targetYaw = yaw, targetPitch = pitch;
  let layers, request;
  let hovered = card.matches(':hover');
  let focused = card.matches(':focus-visible');

  function rebuild() {
    const color = getComputedStyle(device).color;
    const hex = color.match(/\d+/g).slice(0,3).map(n => (+n).toString(16).padStart(2,'0')).join('');
    layers = build(type, '#' + hex);
    render();
  }
  function render() {
    const rotate = camera(yaw,pitch);
    const [a,b] = rotate([1,0,0]), [c,d] = rotate([0,1,0]);
    const project = ([x,y,z]) => rotate([x-cx, y-height/2, z]);
    ctx.resetTransform();
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(5,0,0,5,canvas.width/2,canvas.height/2);
    ctx.lineWidth = .16;
    ctx.lineJoin = 'round';
    for (const layer of layers) {
      if (layer.points) {
        paint(ctx, layer.points.map(project), layer.color);
      } else {
        const [u,v] = project([layer.x,layer.y,layer.z]);
        ctx.save();
        ctx.transform(a,b,c,d,u,v);
        if (layer.screen) {
          display(ctx, layer, cover, hovered || focused);
        } else {
          ctx.fillStyle = layer.color;
          ctx.font = 'italic 900 ' + layer.size + 'px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(layer.text,0,0);
        }
        ctx.restore();
      }
    }
  }

  function tick() {
    request = 0;
    yaw += (targetYaw - yaw) * .22;
    pitch += (targetPitch - pitch) * .22;
    if (Math.abs(targetYaw-yaw) + Math.abs(targetPitch-pitch) < .003) {
      yaw = targetYaw;
      pitch = targetPitch;
    } else request = requestAnimationFrame(tick);
    render();
  }
  function turn(y,p) {
    if (reduced.matches) return;
    targetYaw = y;
    targetPitch = p;
    if (!request) request = requestAnimationFrame(tick);
  }
  card.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const rect = device.getBoundingClientRect();
    const u = (event.clientX - rect.left) / rect.width - .5;
    const v = (event.clientY - rect.top) / rect.height - .5;
    const clamp = n => Math.max(-.5, Math.min(.5, n));
    turn(clamp(u) * .72, -clamp(v) * .45);
  });
  card.addEventListener('pointerenter', () => {
    hovered = true;
    render();
  });
  card.addEventListener('pointerleave', () => {
    hovered = false;
    turn(focused ? 0 : restYaw, focused ? 0 : restPitch);
    render();
  });
  card.addEventListener('focus', () => {
    focused = true;
    turn(0,0);
    render();
  });
  card.addEventListener('blur', () => {
    focused = false;
    turn(restYaw,restPitch);
    render();
  });
  document.querySelector('#mix')?.addEventListener('click', () => requestAnimationFrame(rebuild));
  rebuild();
  device.replaceChildren(canvas);
  document.fonts.ready.then(render);
}
document.querySelectorAll('.machine').forEach(mount);
