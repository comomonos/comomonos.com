import { audioControls } from './audio.js';
import { boot } from './emulator.js';
import { inputs } from './input.js';
import { dismissOutside, preferenceSwitch } from './panels.js';
import { screenScale } from './scale.js';
import { screen } from './screen.js';

const root = document.querySelector('#player');
const find = selector => root.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function zoom(game, returning) {
  if (reduced.matches || !root.animate) return;
  const target = find('.housing');
  const from = game.artwork.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  if (!from.width || !to.width || from.bottom < 0 || from.top > innerHeight) return;
  const x = from.left + from.width/2 - to.left - to.width/2;
  const y = from.top + from.height/2 - to.top - to.height/2;
  const frames = [
    {transform: 'translate('+x+'px,'+y+'px) scale('+from.width/to.width+')'},
    {transform: 'none'}
  ];
  return target.animate(frames, {
    duration: returning ? 190 : 350, easing:'cubic-bezier(.2,.8,.2,1)',
    direction: returning ? 'reverse' : 'normal', fill: 'both'
  });
}

function icon(button, name, label) {
  button.querySelector('use').setAttribute('href','/assets/icons.svg#'+name);
  button.title = label;
  button.setAttribute('aria-label',label);
}

const palette = ['paper','ink','accent','trim','border','shade','toolbar','highlight','button','button-ink'];

function applyTheme(game, video) {
  const theme = game.theme || {};
  for (const name of palette) {
    const color = theme[name];
    if (color && CSS.supports('color',color)) root.style.setProperty('--' + name,color);
  }
  const shades = game.colorPalette?.map(name => theme[name]);
  if (shades?.length === 4 && shades.every(hex => /^#[0-9a-f]{6}$/i.test(hex))) {
    video.setColorPalette(shades.map(hex => hex.slice(1).match(/../g).map(pair => parseInt(pair,16))));
  }
}

// Guides are trusted local fragments. Resolve their links from the game folder
// before inserting them into the homepage dialog.
async function loadGuide(instructions, signal) {
  const sheet = find('.instructions');
  sheet.textContent = 'Loading instructions…';
  try {
    const response = await fetch(instructions, {signal, mode:'same-origin'});
    if (!response.ok) throw new Error('Cannot read ' + instructions);
    const template = document.createElement('template');
    template.innerHTML = await response.text();
    if (signal.aborted) return;
    const article = template.content.querySelector('article');
    if (!article) throw new Error('Missing guide article in ' + instructions);
    for (const el of article.querySelectorAll('img[src],a[href]')) {
      const attr = el.tagName === 'IMG' ? 'src' : 'href';
      el.setAttribute(attr,new URL(el.getAttribute(attr),response.url).href);
    }
    sheet.replaceChildren(article);
  } catch (error) {
    if (signal.aborted) return;
    console.error(error);
    sheet.textContent = 'Could not load the instructions. Close this panel and try again.';
    find('#show-info').addEventListener('click',() => loadGuide(instructions,signal),{once:true,signal});
  }
}

function launch(game, leave) {
  const session = new AbortController();
  const {signal} = session;
  const preference = 'player/device/' + game.type;
  const sound = audioControls(root,preference,signal);
  const lcd = find('.lcd');
  const restart = find('#restart');
  const download = find('#download');
  const message = find('.player-message');
  const pause = find('#pause');
  const pauseMenu = find('.pause-menu');
  const resume = find('#resume');
  const listen = (target, type, fn) => target.addEventListener(type,fn,{signal});
  let emulator, animation, last, audio, output;
  let paused = false, panel = null, fits = true;

  root.setAttribute('aria-label',game.title + ' player');
  const sectionName = game.card.closest('#experiments') ? 'Experiments' : 'Games';
  const back = find('#leave-game');
  back.querySelector('span').textContent = sectionName;
  back.title = 'Back to ' + sectionName.toLowerCase();
  back.setAttribute('aria-label',back.title);
  lcd.setAttribute('aria-label',game.title + ' game screen');
  download.href = game.rom;
  download.title = 'Download ' + game.title + ' ROM';
  download.setAttribute('aria-label',download.title);
  const itch = find('#game-itch');
  itch.hidden = !game.itch;
  if (game.itch) itch.href = game.itch;
  else itch.removeAttribute('href');
  // A monochrome cartridge can start in either shell shown in the gallery.
  const machine = game.artwork.parentElement;
  root.dataset.device = game.type === 'classic' && game.device === 'color' ? 'color' : game.type;
  // The plastic follows the gallery device, independently of the LCD palette.
  const model = getComputedStyle(machine);
  root.style.setProperty('--shell',game.shell || model.color);
  message.hidden = true;
  pauseMenu.hidden = true;
  lcd.classList.add('starting');

  const playing = () => emulator && fits && !paused && !panel && !signal.aborted;
  const input = inputs(root,signal,playing,(active,previous) => {
    if (!emulator) return;
    for (const key of previous) if (!active.has(key)) emulator.key(key,false);
    for (const key of active) if (!previous.has(key)) emulator.key(key,true);
  });
  root.showModal();
  document.documentElement.classList.add('playing');
  const stage = find('.play-space');
  const device = find('.handheld');
  const rotate = find('#rotate');
  const advance = game.type === 'advance';
  const [nativeWidth,nativeHeight] = advance ? [240,160] : [160,144];
  const housing = find('.housing');
  const upright = advance ? 'fold' : 'portrait';
  const horizontal = advance ? 'wide' : 'landscape';
  for (const element of root.querySelectorAll('.advance-only')) element.hidden = !advance;
  const scale = screenScale(nativeWidth,nativeHeight,fit,preference,signal);
  let preferredLayout;
  function fit() {
    const width = stage.clientWidth, height = stage.clientHeight;
    const tall = advance ? width < height && width < 760
      : height >= 920 || width < (height < 500 ? height : height * 1.2);
    const previous = device.dataset.layout;
    const layouts = tall ? [upright,horizontal] : [horizontal,upright];
    const size = scale.fit(housing,layouts,preferredLayout);
    if (fits !== size.fits) {
      fits = size.fits;
      if (emulator) update();
      if (fits && !panel) (paused ? resume : lcd).focus({preventScroll:true});
    }
    if (previous !== size.layout && panel?.id === 'controls') input.report();
    rotate.disabled = !size.canRotate;
    rotate.title = size.canRotate ? '' : scale.hidden()
      ? 'Show the device to rotate it.'
      : 'The other orientation needs more room.';
    const next = size.layout === upright ? 'landscape' : 'portrait';
    rotate.querySelector('span').textContent = 'Rotate to ' + next;
  }
  fit();
  const size = new ResizeObserver(fit);
  size.observe(stage);
  signal.addEventListener('abort', () => size.disconnect(), {once:true});
  listen(rotate,'click',() => {
    preferredLayout = device.dataset.layout === upright ? horizontal : upright;
    fit();
  });
  const transition = zoom(game,false);
  transition?.finished.then(() => transition.cancel(),()=>{});
  lcd.focus({preventScroll:true});

  const shader = preferenceSwitch(find('#lcd-shader'),preference + '/shader',true,enabled => video.setShader(enabled),signal);
  const video = screen(lcd,game.type,signal,shader());
  applyTheme(game,video);
  find('#show-info').addEventListener('click',() => loadGuide(game.instructions,signal),{once:true,signal});
  const switchDevice = find('#switch-device');
  switchDevice.hidden = game.type !== 'classic';
  if (!switchDevice.hidden) {
    function setDevice(type) {
      root.dataset.device = type;
      const classic = type === 'classic';
      switchDevice.querySelector('use').setAttribute('href','/assets/icons.svg#switch-' + (classic ? 'color' : 'classic'));
      switchDevice.querySelector('span').textContent = classic ? 'Switch to Game Boy Color' : 'Switch to Game Boy Classic';
      video.setDevice(type);
    }
    setDevice(root.dataset.device);
    listen(switchDevice,'click',() => {
      setDevice(root.dataset.device === 'classic' ? 'color' : 'classic');
      fit();
    });
  }
  function notice(text) {
    message.hidden = false;
    message.textContent = text;
  }
  function tick(now) {
    if (!playing()) return;
    input.poll();
    const ms = now - last;
    const pixels = emulator.step(ms);
    if (pixels) {
      video.draw(pixels);
      lcd.classList.remove('starting');
    }
    last = now;
    animation = requestAnimationFrame(tick);
  }
  function soundState() {
    if (!audio) return;
    if (paused || panel || !fits) audio.suspend().catch(()=>{});
    else unlock();
  }
  function unlock() {
    if (navigator.userActivation?.hasBeenActive === false) return;
    if (audio?.state === 'suspended' && fits && !paused && !panel) {
      audio.resume().catch(()=>{});
    }
  }
  function update() {
    cancelAnimationFrame(animation);
    input.release();
    soundState();
    icon(pause,paused ? 'play' : 'pause',paused ? 'Resume' : 'Pause');
    pauseMenu.hidden = !paused || !!panel;
    if (playing()) {
      last = performance.now();
      animation = requestAnimationFrame(tick);
    } else emulator?.flush();
  }
  function toggle() {
    paused = !paused;
    update();
    (paused ? resume : lcd).focus();
  }
  listen(pause,'click',toggle);
  listen(resume,'click',toggle);
  listen(stage,'click',event => {
    if (!pauseMenu.hidden && !pauseMenu.contains(event.target)) toggle();
  });
  listen(find('#leave-game'),'click',leave);
  listen(root,'cancel',event => {
    if (event.target !== root) return;
    event.preventDefault();
    leave();
  });
  listen(root,'keydown',event => {
    if (panel || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (!event.repeat) leave();
      return;
    }
    if (event.repeat) return;
    if (event.code === 'KeyP') toggle();
    if (event.code === 'KeyM') sound.toggleMute();
  });
  for (const button of root.querySelectorAll('[aria-haspopup="dialog"][aria-controls]')) {
    const child = find('#'+button.getAttribute('aria-controls'));
    dismissOutside(child,signal);
    listen(button,'click',() => {
      panel = child;
      update();
      child.returnValue = '';
      child.showModal();
      if (child.id === 'controls') input.report();
      child.querySelector('.panel-body')?.scrollTo(0,0);
    });
    listen(child,'close',() => {
      panel = null;
      if (button === restart && child.returnValue === 'restart') start();
      else update();
      if (fits) (paused ? resume : lcd).focus({preventScroll:true});
      else find('#show-display').focus({preventScroll:true});
    });
  }
  listen(document,'visibilitychange',() => {
    if (document.hidden && !paused) {
      paused = true;
      update();
    }
  });
  listen(window,'pagehide',() => emulator?.flush());

  // Unlock audio inside the original click. A deep link may need a gesture.
  try {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    output = sound.connect(audio);
  } catch { /* Keep playing without audio. */ }
  find('#show-audio').hidden = !output;
  listen(root,'pointerdown',unlock);
  listen(root,'keydown',unlock);
  let loading, warning;
  function warn(text) {
    notice(text);
    clearTimeout(warning);
    warning = setTimeout(() => {
      warning = null;
      message.hidden = true;
    },4000);
  }
  async function start() {
    restart.disabled = true;
    input.release();
    emulator?.destroy();
    emulator = null;
    paused = false;
    update();
    lcd.classList.add('starting');
    message.hidden = true;
    loading = setTimeout(()=>notice('Loading cartridge…'),600);
    try {
      const machine = await boot(game,output,signal,warn);
      if (!machine || signal.aborted) return;
      video.setNativeColor(machine.nativeColor);
      if (!warning) message.hidden = true;
      emulator = machine;
      update();
    } catch (error) {
      if (signal.aborted) return;
      console.error(error);
      notice('Could not load the cartridge. Pause and choose Restart to retry.');
    } finally {
      clearTimeout(loading);
      if (!signal.aborted) restart.disabled = false;
    }
  }
  start();

  return async function close() {
    session.abort();
    clearTimeout(loading);
    clearTimeout(warning);
    cancelAnimationFrame(animation);
    panel?.close();
    emulator?.destroy();
    audio?.close().catch(()=>{});
    emulator = null;
    input.release();
    transition?.cancel();
    const reverse = zoom(game,true);
    await reverse?.finished.catch(()=>{});
    reverse?.cancel();
    root.close();
    root.style.removeProperty('--shell');
    for (const name of palette) root.style.removeProperty('--' + name);
    find('.instructions').replaceChildren();
    document.documentElement.classList.remove('playing');
    game.card.focus({preventScroll:true});
  };
}

export function connectPlayer(library) {
  if (!root.showModal) {
    for (const game of library.values()) game.card.href = game.itch || game.rom;
    return;
  }
  let current, close, closing;
  function leave() {
    if (history.state?.cartridge) history.back();
    else {
      const section = current.card.closest('section');
      history.replaceState(null,'','#' + section.id);
      route();
      section.scrollIntoView();
    }
  }
  async function route() {
    if (closing || current?.card.hash === location.hash) return;
    if (close) {
      closing = close();
      current = null;
      close = null;
      await closing;
      closing = null;
    }
    current = library.get(location.hash.split('#play/')[1]);
    if (current) close = launch(current,leave);
  }
  // The gallery cancels clicks after a drag before they bubble here.
  document.addEventListener('click',event => {
    const card = event.target.closest('[data-cartridge]');
    if (!card || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (root.open) return;
    history.pushState({cartridge:card.dataset.cartridge},'',card.hash);
    route();
  });
  window.addEventListener('hashchange',route);
  route();
}
