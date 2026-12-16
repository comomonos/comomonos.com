const button = document.querySelector('#bananas');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const layer = document.createElement('div');
layer.className = 'banana-burst';
layer.setAttribute('aria-hidden', 'true');
document.body.append(layer);

const experiments = document.querySelector('.experiments');
const mix = document.querySelector('#mix');
const colors = ['--pink', '--purple', '--yellow', '--green'];
mix.hidden = false;
mix.addEventListener('click', () => {
  const palette = colors.map(color => getComputedStyle(experiments).getPropertyValue(color));
  colors.forEach((color, i) => experiments.style.setProperty(color, palette[(i + 1) % colors.length]));
  if (!reducedMotion.matches) {
    mix.animate({ transform: ['rotate(0)', 'rotate(27deg)', 'rotate(-27deg)', 'rotate(0)'] }, 350);
  }
});

button.hidden = false;
button.addEventListener('click', () => {
  const box = button.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const still = reducedMotion.matches;
  const count = still ? 8 : 32;

  // Keep the page clickable and limit the number of sprites even on rapid taps.
  while (layer.childElementCount > 96 - count) layer.firstChild.remove();

  for (let i = 0; i < count; i++) {
    const size = 24 + Math.floor(Math.random() * 4) * 12;
    const banana = new Image(size, size);
    banana.src = '/assets/banana.svg';
    banana.alt = '';
    layer.append(banana);

    if (still) {
      const angle = 2 * Math.PI * i / count;
      banana.style.left = x + Math.cos(angle) * (box.width / 2 + 40) - size / 2 + 'px';
      banana.style.top = y + Math.sin(angle) * 86 - size / 2 + 'px';
      setTimeout(() => banana.remove(), 900);
      continue;
    }

    // Sample a ballistic arc, then bounce once at the bottom of the viewport.
    const vx = (Math.random() - .28) * Math.min(innerWidth * 1.4, 1800);
    const spin = (Math.random() - .5) * 1100;
    let vy = -250 - Math.random() * 870;
    let height = y - size / 2;
    const frames = [];
    let bounced = false;
    for (let step = 0; step < 100; step++) {
      const t = step / 30;
      const left = x - size / 2 + vx * t;
      frames.push({ transform: `translate(${left}px, ${height}px) rotate(${spin * t}deg)` });
      vy += 1800 / 30;
      height += vy / 30;
      if (!bounced && height >= innerHeight - size) {
        height = innerHeight - size;
        vy *= -.38;
        bounced = true;
      }
      if (height > innerHeight + size) break;
    }
    const motion = banana.animate(frames, { duration: frames.length * 1000 / 30, easing: 'linear' });
    motion.onfinish = () => banana.remove();
  }
});
