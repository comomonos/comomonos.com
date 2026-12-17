import { camera, paint } from './poly.js';
import { build } from './hardware.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const touchUI = matchMedia('(hover: none), (pointer: coarse)');

// The flask changes the shells downstairs only.
const experiments = document.querySelector('#experiments');
const mix = experiments.querySelector('#mix');
mix.hidden = false;
mix.addEventListener('click', () => {
  const machines = [...experiments.querySelectorAll('.machine')];
  const colors = machines.map(machine => getComputedStyle(machine).color);
  machines.forEach((machine, i) => {
    machine.style.color = colors[(i + 1) % colors.length];
  });
});

// Draw in the local coordinates of the recessed panel. The art and the prompt
// share the exact same projection as the corners of the bezel.
function display(ctx, {w,h}, cover, prompt) {
  const image = cover.querySelector('img');
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const sw = w / scale, sh = h / scale;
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
  if (!prompt) return;
  if (prompt === 'full') {
    ctx.fillStyle = '#09052370';
    ctx.fillRect(0,0,w,h);
    ctx.translate(w/2, h*.56);
  } else {
    // Keep the title art visible on screens without hover.
    ctx.translate(w/2, h*.72);
    ctx.scale(.62, .62);
  }
  function button(color, x, y, width, height) {
    ctx.fillStyle = color;
    ctx.fillRect(x+2, y, width-4, height);
    ctx.fillRect(x, y+2, width, height-4);
  }
  button('#100c27', -20,-10,40,21);
  button('#dc771d', -19,-9,38,19);
  button(prompt === 'pressed' ? '#fff6c1' : '#ffdf53', -19,-9,38,17);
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
  // A 60 × 54 unit LCD maps to 160 × 144 pixels, the Advance to 240 × 160.
  const scale = 160 / 60;
  canvas.width = (width + margin * 2) * scale;
  canvas.height = (height + margin * 2) * scale;
  ctx.imageSmoothingEnabled = false;
  canvas.style.width = (100 + 200 * margin / width) + '%';
  canvas.style.height = (100 + 200 * margin / height) + '%';

  const side = card.matches(':nth-child(odd)') ? 1 : -1;
  const restYaw = side * .28;
  const restPitch = -.16;
  let yaw = restYaw, pitch = restPitch, targetYaw = yaw, targetPitch = pitch;
  let layers, request;
  let hovered = !touchUI.matches && card.matches(':hover');
  let focused = card.matches(':focus-visible');
  let touch = null, dragged = false;

  function rebuild() {
    const color = getComputedStyle(device).color;
    const hex = color.match(/\d+/g).slice(0,3).map(n => (+n).toString(16).padStart(2,'0')).join('');
    layers = build(type, '#' + hex);
    render();
  }
  function playPrompt() {
    if (touch) return dragged ? 'compact' : 'pressed';
    if (hovered || focused) return 'full';
    return touchUI.matches ? 'compact' : null;
  }
  function render() {
    const prompt = playPrompt();
    const rotate = camera(yaw,pitch);
    const [a,b] = rotate([1,0,0]), [c,d] = rotate([0,1,0]);
    const project = ([x,y,z]) => rotate([x-cx, y-height/2, z]);
    ctx.resetTransform();
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
    ctx.lineWidth = .16;
    ctx.lineJoin = 'round';
    for (const layer of layers) {
      if (layer.points) {
        const points = layer.points.map(project);
        paint(ctx, points, layer.color);
        if (!layer.surface) continue;
        // Only front-facing caps have textures. Clip to the polygon just
        // painted and use the same projection as the screen.
        const {map, dx, dy} = layer.surface;
        ctx.save();
        ctx.clip();
        ctx.transform(a,b,c,d,points[0][0],points[0][1]);
        ctx.drawImage(map,dx,dy);
        ctx.restore();
      } else {
        const [u,v] = project([layer.x,layer.y,layer.z]);
        ctx.save();
        ctx.transform(a,b,c,d,u,v);
        display(ctx, layer, cover, prompt);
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
    if (reduced.matches || (y === targetYaw && p === targetPitch)) return;
    targetYaw = y;
    targetPitch = p;
    if (!request) request = requestAnimationFrame(tick);
  }
  function settle() {
    turn(focused ? 0 : restYaw, focused ? 0 : restPitch);
    render();
  }
  const clamp = n => Math.max(-.5, Math.min(.5, n));
  card.addEventListener('pointerdown', event => {
    if (!event.isPrimary) return;
    dragged = false;
    if (event.pointerType !== 'touch') return;
    hovered = false;
    focused = false;
    touch = { id: event.pointerId, x: event.clientX, y: event.clientY, width: device.clientWidth };
    turn(0,0);
    render();
  });
  card.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') {
      if (event.pointerId !== touch?.id) return;
      const dx = event.clientX - touch.x, dy = event.clientY - touch.y;
      if (!dragged && Math.hypot(dx, dy) < 10) return;
      if (!dragged) {
        dragged = true;
        render();
      }
      turn(clamp(dx * 1.8 / touch.width), -clamp(dy / touch.width) * .45);
      return;
    }
    const rect = device.getBoundingClientRect();
    const u = (event.clientX - rect.left) / rect.width - .5;
    const v = (event.clientY - rect.top) / rect.height - .5;
    turn(clamp(u) * .72, -clamp(v) * .45);
  });
  function release(event) {
    if (event.pointerId !== touch?.id) return;
    touch = null;
    settle();
  }
  card.addEventListener('pointerup', release);
  card.addEventListener('pointercancel', release);
  card.addEventListener('lostpointercapture', release);
  // A drag that ends near its starting point can still produce a native click.
  // Keyboard activation has no click count and should always follow the link.
  card.addEventListener('click', event => {
    if (dragged && event.detail > 0) event.preventDefault();
  });
  card.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return;
    hovered = true;
    render();
  });
  card.addEventListener('pointerleave', event => {
    if (event.pointerType === 'touch') return;
    hovered = false;
    settle();
  });
  card.addEventListener('focus', () => {
    focused = card.matches(':focus-visible');
    if (focused) settle();
  });
  card.addEventListener('blur', () => {
    focused = false;
    settle();
  });
  touchUI.addEventListener('change', () => {
    hovered = !touchUI.matches && card.matches(':hover');
    settle();
  });
  if (experiments.contains(device)) mix.addEventListener('click', rebuild);
  rebuild();
  device.replaceChildren(canvas);
  document.fonts.ready.then(render);
}
document.querySelectorAll('.machine').forEach(mount);
