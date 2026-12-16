import { band } from './poly.js';

const dark = '#1c1832';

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

// One texel per model unit. These transparent overlays can be shared across
// instances and palette changes since lighting and shell color are separate.
const textures = new Map();
function texture(path, material) {
  const x = path.map(p => p[0]), y = path.map(p => p[1]);
  const left = Math.floor(Math.min(...x)), top = Math.floor(Math.min(...y));
  const width = Math.ceil(Math.max(...x)) - left;
  const height = Math.ceil(Math.max(...y)) - top;
  const key = `${material}-${width}x${height}`;
  if (!textures.has(key)) textures.set(key, bake(material, width, height));
  return {map: textures.get(key), dx: left - path[0][0], dy: top - path[0][1]};
}

function bake(material, width, height) {
  const map = document.createElement('canvas');
  map.width = width;
  map.height = height;
  const ctx = map.getContext('2d');
  const pixels = ctx.createImageData(width, height);
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const u = (i + .5) / width, v = (j + .5) / height;
      const diagonal = u + .56*v;
      let value;
      if (material === 'glass') {
        value = .055 * (1 - v);
        if (diagonal < .26 || (diagonal > .31 && diagonal < .38)) value += .14;
        if (diagonal > 1.14 && diagonal < 1.38) value += .06;
        if (j === 0 || i === 0) value += .17;
      } else if (material === 'button') {
        value = .18 - .39*v - .18*u;
        if (v < .22 && u < .65) value += .34;
        if (u + v > 1.4) value -= .18;
      } else {
        value = .17 - .21*v - .095*u;
        if (diagonal < .42) value += .07;
        if (v > .88) value -= .07;
        if (i === 0 || j === 0) value += .17;
        if (i === width-1 || j === height-1) value -= .12;
      }
      const shade = Math.round(value * 20);
      pixels.data.set(shade > 0 ? [255,250,255,shade*12] : [25,10,66,-shade*12], 4*(i+j*width));
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return map;
}

function tint(color, target, amount) {
  const a = parseInt(color.slice(1),16), b = parseInt(target.slice(1),16);
  return '#' + [16,8,0].map(shift => Math.round(((a >> shift)&255)*(1-amount) +
    ((b >> shift)&255)*amount).toString(16).padStart(2,'0')).join('');
}

// Two half-circles joined by straight sides, for paired controls and vents.
function slot(x,y,w,h,angle) {
  if (h > w) return slot(x,y,h,w,angle + Math.PI/2);
  const radius = h/2, offset = (w-h)/2;
  const c = Math.cos(angle), s = Math.sin(angle);
  const path = [];
  for (const sign of [1,-1]) {
    for (let i = -3; i <= 3; i++) {
      const a = i * Math.PI / 6;
      const u = sign * (offset + radius * Math.cos(a));
      const v = sign * radius * Math.sin(a);
      path.push([x + c*u - s*v, y + s*u + c*v]);
    }
  }
  return path;
}

export function build(type, shell) {
  // Draw from the back toward the viewer within the allowed tilt range.
  const layers = [];
  function face(points, color, surface) { layers.push({points, color, surface}); }
  function sides(a, b, color) { for (const points of band(a,b)) face(points,color); }
  function solid(path, color, back, front, bevel = 0, material) {
    const edge = at(path, front - bevel);
    if (back < front - bevel) sides(at(path, back), edge, color);
    const top = bevel ? inset(path, bevel) : path;
    const cap = at(top, front);
    if (bevel) sides(edge, cap, color);
    face(cap, color, material && texture(top,material));
  }
  function stripe(x,y,w,h,z,color) { face(at(rect(x,y,w,h),z),color); }
  function sidePanel(x, y, z, height, depth, color) {
    const path = rect(z,y,depth,height).map(([u,v]) => [x,v,u]);
    face(x < 56 ? path : path.reverse(),color);
  }
  function spectrum(x,y,w,z) {
    const colors = ['#fa476f','#ffac43','#ffe674','#44d9c1','#817bff'];
    colors.forEach((color,i) => {
      const start = x+i*w, end = start+w;
      face(at([[start+1,y],[end+1,y],[end,y+2],[start,y+2]],z),color);
    });
  }
  function casework(path) {
    solid(inset(path,1.3),shell,-16,-13,1.1);
    solid(path,shell,-13,-8.4,.85);
    solid(inset(path,.6),tint(shell,dark,.72),-8.4,-7.2);
    solid(path,shell,-7.2,-1,2.1);
    solid(inset(path,2.1),shell,-1,0,1.2,'plastic');
  }
  function lcd(x,y,w,h,z = 0) {
    sides(at(rect(x-1,y-1,w+2,h+2), z+1.2), at(rect(x,y,w,h),z), '#373044');
    stripe(x-.3,y-.3,w+.6,h+.6,z,'#090618');
    layers.push({x, y, z, w, h});
  }
  function bezel(path,color) {
    face(at(inset(path,-.6),0),tint(shell,dark,.57));
    solid(path,color,0,1.2,.7,'glass');
  }

  // Molded button wells have a light lower lip and a dark inner bevel.
  const lip = tint(shell,'#ffffff',.44);
  const well = tint(shell,'#241739',.43);
  function recess(path, depth = .85) {
    face(at(path.map(([x,y])=>[x,y+.6]),0),lip);
    face(at(path,0),well);
    face(at(inset(path,depth),0),tint(shell,dark,.24));
  }
  function pad(x,y,size=1) {
    const path = [[-4,-11],[4,-11],[4,-4],[11,-4],[11,4],[4,4],[4,11],[-4,11],
      [-4,4],[-11,4],[-11,-4],[-4,-4]].map(([u,v])=>[x+u*size,y+v*size]);
    recess(disc(x,y,13.4*size));
    face(at(inset(path,-.85),0),dark);
    solid(path,'#29283c',0,2.6,.5);
    solid(inset(path,.5),'#4d4b62',2.6,4,1.25,'button');
    for (let i = 0; i < 4; i++) {
      const a = i*Math.PI/2;
      const arrow = [[-1.85,-6],[0,-8],[1.85,-6]].map(([u,v])=>[
        x+(u*Math.cos(a)-v*Math.sin(a))*size, y+(u*Math.sin(a)+v*Math.cos(a))*size]);
      face(at(arrow,4),'#262337');
    }
  }
  function key(x,y,color,r=5.8) {
    face(at(disc(x,y,r+1.1),0),dark);
    solid(disc(x,y,r),tint(color,dark,.45),0,2.8,.4);
    solid(disc(x,y,r-.35),color,2.8,4.1,1,'button');
  }
  function functionKey(x,y,angle,length=10) {
    recess(slot(x,y,length+2.6,5.8,angle),.6);
    solid(slot(x,y,length,3.8,angle),'#544d67',0,2,.75,'button');
  }
  function vents(x,y,count,dx,dy,length,angle) {
    for (let i = 0; i < count; i++) {
      const u = x+i*dx, v = y+i*dy;
      face(at(slot(u,v+.52,2,length,angle),0),lip);
      face(at(slot(u,v,2,length,angle),0),well);
      face(at(slot(u,v-.4,1.45,length-1,angle),0),dark);
    }
  }

  if (type === 'pc') {
    const beige = '#eee1c6', plastic = '#cbbfac', trim = '#927f7e';
    solid(rect(8,101,96,5,1),'#514758',-20,-2,1);
    solid(rect(6,85,100,19,1.5),plastic,-31,1,1.3,'plastic');
    for (const x of [6,106]) {
      for (let i = 0; i < 7; i++) sidePanel(x,89,-27+3*i,10,1.4,trim);
    }
    solid(rect(8,87,96,15,1),beige,1,1.6,.55,'plastic');
    // Ribbed intake, rocker switch and two different drive bays.
    for (let i = 0; i < 9; i++) {
      stripe(12+2.35*i,90,1.45,9,1.6,trim);
      stripe(12+2.35*i,90,1,8.2,1.6,'#4e4957');
    }
    solid(rect(36,89,9,10,1),'#5f5561',1.6,2,.4);
    solid(rect(37.5,90,6,7), '#cc484b',2,3.6,.75,'button');
    stripe(48,91,5,1.5,1.6,'#f3a332');
    stripe(48,95,5,1.5,1.6,trim);
    for (const [x,y,w] of [[56,88,45],[66,95,35]]) {
      stripe(x,y,w,6,1.6,'#766774');
      solid(rect(x+.5,y+.5,w-1,5),plastic,1.6,2,.4);
      stripe(x+2,y+1.3,w-9,1.8,2,'#3e3549');
      solid(rect(x+w-6,y+2,4,2.3),beige,2,2.8,.45);
    }
    // Tapered CRT on a swiveling pedestal, with a stepped glass rim.
    solid(rect(24,80,64,6,2),trim,-17,-2,1);
    solid(rect(30,77,52,7,1),plastic,-17,-4,1);
    const monitor = rect(8,1,96,81,4);
    sides(at(rect(22,15,68,53,4),-36),at(monitor,-12),'#d0bea7');
    solid(monitor,plastic,-12,-9,1);
    solid(monitor,beige,-8.6,0,2.5,'plastic');
    sides(at(rect(12,6,88,68,2),0),at(rect(14.5,8.5,83,63,1),-2.2),trim);
    lcd(16,10,80,60,-3.4);
    spectrum(15,76,2.7,0);
    for (let i = 0; i < 3; i++) solid(rect(64+7*i,75.2,5.4,2.6,.5),plastic,0,.7,.5);
    solid(rect(88,74.9,8,3.8,.6),'#81777a',0,.6,.35);
    solid(rect(89,75.3,6,2.9,.45),beige,.6,1.4,.52);
    // Staggered key rows, separated number pad and sculpted two-button mouse.
    stripe(34,104,1,6,1,trim);
    stripe(90,104,1,3,1,trim);
    stripe(90,106,7.5,1,1,trim);
    stripe(96.5,106,1,6,1,trim);
    solid([[14,108],[82,108],[86,125],[10,125]],plastic,-2,3,1,'plastic');
    face(at([[15,109],[81,109],[84,123],[12,123]],3),'#716675');
    const rows = [
      [4,...Array(11).fill(4),4],
      [6,...Array(10).fill(4),7],
      [7,...Array(10).fill(4),7],
      [6,5,26,5,6,7],
    ];
    rows.forEach((keys,row) => {
      let x = 15.8-row*.82;
      function cap(w,shade) {
        solid(rect(x,109.8+row*3.25,w-.56,2.72),shade,3,4.2,.43);
        x += w;
      }
      keys.forEach((w,i) => {
        const keycap = w === 4 || w > 10 ? beige : '#b1a69e';
        cap(w, row === 0 && i === 0 ? '#d47566' : keycap);
      });
      x = 69.6+row*.65;
      for (let j = 0; j < 3; j++) cap(3.9, j === 2 ? '#b1a69e' : beige);
    });
    solid(rect(90,110,13,15,3),plastic,-1,3.4,1.8,'plastic');
    solid(rect(91,110,11,7,1.5),beige,3.4,4.1,.7,'plastic');
    stripe(96.2,110,.6,7,4.1,trim);
    stripe(91.4,116.7,10.2,.6,4.1,trim);
  } else if (type === 'advance') {
    for (const x of [8,104]) solid(rect(x,21,36,14,4),'#e2daf8',-11,-2,1.65,'plastic');
    casework([[43,17],[105,17],[116,19],[121,22],[124,27],[135,27],[142,31],[146,39],
      [148,50],[148,76],[146,87],[142,95],[134,100],[113,105],[89,108],[59,108],
      [35,105],[14,100],[6,95],[2,87],[0,76],[0,50],[2,39],[6,31],[13,27],[24,27],[27,22],[32,19]]);
    for (const sign of [-1,1]) {
      // Raised, faceted grip panels and shoulder seams.
      const grip = [[3,49],[5,40],[9,34],[15,31],[24,31],[24,93],[15,95],[9,92],[5,85],[3,75]];
      const path = sign>0 ? grip : grip.map(([x,y])=>[148-x,y]).reverse();
      face(at(path,0),tint(shell,dark,.2));
      const inner = inset(path,.65);
      face(at(inner,0),shell,texture(inner,'plastic'));
    }
    bezel([[43,22],[105,22],[116,24],[121,28],[122,88],[119,94],[111,97],[93,100],
      [55,100],[37,97],[29,94],[26,88],[27,28],[32,24]],'#211d37');
    lcd(29,31,90,60);
    spectrum(68,94,2.2,1.2);
    pad(14,55,.86);
    recess(slot(134,56,25.8,13,-.65));
    key(129,60,'#dcd5f0',4.6);
    key(139,52,'#dcd5f0',4.6);
    functionKey(14,74,-.16,7);
    functionKey(14,84,-.16,7);
    vents(128,81,4,3.8,-1.7,10,.06);
  } else {
    const classic = type === 'classic';
    if (classic) {
      casework([[16,1],[96,1],[100,5],[100,106],[98,113],[94,119],[88,123],[80,125],[16,125],[12,121],[12,5]]);
      stripe(13,6,86,1,0,well);
      stripe(15,7,82,.6,0,lip);
      for (const x of [21,90]) stripe(x,1,1,5,0,well);
      solid(rect(26,.7,12,2.8,.5),well,0,1,.4);
      bezel([[20,9],[92,9],[95,12],[95,67],[93,72],[88,76],[20,76],[17,73],[17,12]],'#514e63');
      stripe(21,10.5,70,.85,1.2,'#be3e73');
      stripe(21,12,70,.65,1.2,'#211951');
      vents(74,116,6,3.5,-1.55,7,-.38);
      stripe(51,123,10,2,0,well);
    } else {
      casework([[21,0],[91,0],[96,2],[99,6],[100,11],[100,104],[98,111],[94,116],[86,120],
        [73,123],[56,125],[39,123],[26,120],[18,116],[14,111],[12,104],[12,11],[13,6],[16,2]]);
      bezel([[24,5],[88,5],[92,7],[94,11],[94,68],[92,73],[86,76],[70,78],[42,78],
        [26,76],[20,73],[18,68],[18,11],[20,7]],'#1c192c');
      spectrum(48,72,3,1.2);
      vents(77,114,5,3.4,-1.6,6,-.36);
    }
    // Knurled volume wheel and the link port on the opposite edge.
    sidePanel(12,28,-12,16,8,dark);
    sidePanel(12,29,-11,14,6,'#666178');
    for (let i = 0; i < 6; i++) sidePanel(12,30+2.25*i,-11,.9,6,'#36314a');
    sidePanel(100,30,-12,13,8,well);
    sidePanel(100,31,-11,11,6,dark);
    sidePanel(100,33,-10,7,2,lip);
    lcd(26,14,60,54);
    pad(32,97);
    recess(slot(81.5,93.5,33.5,16.5,-.48));
    const color = classic ? '#cf205c' : '#48435e';
    key(74,97.5,color);
    key(89,89.5,color);
    for (const x of [47,61]) functionKey(x,113,classic ? -.37 : 0);
  }
  return layers;
}
