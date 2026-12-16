// One horizontal Aseprite strip per character. Distances in em are sprite pixels.
function part(parent, className) {
  const node = document.createElement('span');
  node.className = className;
  node.setAttribute('aria-hidden', 'true');
  parent.append(node);
  return node;
}

function actor(parent, name, width, height, frames) {
  const base = part(parent, 'actor ' + name);
  const sprite = part(base, 'sprite');
  sprite.style.width = width + 'em';
  sprite.style.height = height + 'em';
  sprite.style.backgroundImage = 'url(/vibes/cast/' + name + '.png)';
  let pose;
  return (x, y, frame) => {
    base.style.transform = 'translateX(' + Math.round(x) + 'em)';
    sprite.style.transform = 'translateY(' + -Math.round(y) + 'em)';
    if (pose !== frame) {
      sprite.style.backgroundPositionX = 100 * frame / (frames - 1) + '%';
      pose = frame;
    }
    base.classList.toggle('airborne', y > 3);
  };
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const runway = document.querySelector('.runway');
const courier = actor(runway, 'courier', 41, 60, 8);
const crab = actor(runway, 'crab', 18, 31, 4);
const pickups = [.38, .62, .86].map(position => {
  const item = part(runway, 'pickup');
  item.style.left = 100 * position + '%';
  return {position, item};
});
let width;
new ResizeObserver(() => {
  width = runway.clientWidth / parseFloat(getComputedStyle(runway).fontSize);
  chase(elapsed);
}).observe(runway);

const arc = t => 4 * t * (1 - t);
function chase(time) {
  if (!width) return;
  const speed = Math.min(185, 90 + width / 18);
  const x = (time * speed + width * .18 + 34) % (width + 165) - 34;
  const reach = Math.min(78, width * .11);
  let jump = 0;
  for (const {position, item} of pickups) {
    const distance = x - position * width;
    if (Math.abs(distance) < reach) jump = arc(.5 + distance / (2 * reach));
    item.classList.toggle('caught', distance > -12);
  }
  courier(x, jump * 32, jump > .1 ? 1 : Math.floor(time * 13) % 8);
  const step = (time * 1.8) % 1;
  crab(x - Math.min(76, width * .13), arc(Math.min(step * 1.6, 1)) * 14,
    jump > .4 ? 3 : 1 + Math.floor(time * 9) % 2);
}

// Pause while the footer is offscreen.
let visible = false, frame, last = 0, elapsed = 0;
function tick(time) {
  if (time - last >= 32) {
    elapsed += Math.min(.08, (time - last) / 1000);
    last = time;
    chase(elapsed);
  }
  frame = requestAnimationFrame(tick);
}
function update() {
  cancelAnimationFrame(frame);
  if (reduced.matches) {
    elapsed = 0;
    chase(0);
  } else if (visible && !document.hidden) {
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
}
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  update();
}).observe(runway);
reduced.addEventListener('change', update);
document.addEventListener('visibilitychange', update);
