import { preferenceSwitch } from './panels.js';

const buttonSize = 44;
const compactSize = 32;

// Zoom or a monitor change can alter the available display pixels
// without changing the size of the player in CSS pixels.
export function watchDensity(refresh, signal) {
  const resolution = matchMedia('(resolution: ' + devicePixelRatio + 'dppx)');
  resolution.addEventListener('change',() => {
    watchDensity(refresh,signal);
    refresh();
  },{once:true,signal});
}

export function screenScale(nativeWidth, nativeHeight, resize, preference, signal) {
  const player = document.querySelector('#player');
  const toggle = player.querySelector('#toggle-device');
  const warning = player.querySelector('#size-warning');
  const integer = preferenceSwitch(player.querySelector('#integer-scaling'),preference + '/integer',true,resize,signal);
  watchDensity(resize,signal);
  function setHidden(hidden) {
    player.classList.toggle('screen-only',hidden);
    toggle.setAttribute('aria-checked',!hidden);
  }
  const hidden = () => player.classList.contains('screen-only');
  toggle.addEventListener('click',() => {
    setHidden(!hidden());
    resize();
  },{signal});

  // Measure the complete drawing at 1×. Its proportions live in the
  // hardware CSS, including the compact monitor's fixed-height buttons.
  function dimensions(frame) {
    const css = getComputedStyle(frame);
    const unit = nativeWidth / Number(css.getPropertyValue('--screen'));
    const width = Number(css.getPropertyValue('--w')) * unit;
    const height = Number(css.getPropertyValue('--h')) * unit;
    const extra = parseFloat(css.getPropertyValue('--extra-height')) || 0;
    return {width,height,extra};
  }

  function fit(frame, layouts = [null], preferred) {
    const style = getComputedStyle(player);
    const bounds = player.getBoundingClientRect();
    const width = bounds.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const height = bounds.height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);

    // Fit whole game pixels on the display, then size the case in CSS units.
    // At fractional zoom an exact 480-pixel span can measure 479.99999.
    function scaleAlong(available, required) {
      if (!integer()) return available / required;
      const pixels = Math.round(available * devicePixelRatio);
      return Math.floor(pixels / required) / devicePixelRatio;
    }

    // Keep the toolbar above the picture or split it across the two
    // side margins when doing so allows a larger picture.
    function capacity(w,h,extra = 0) {
      const above = Math.min(scaleAlong(width,w),scaleAlong(height - compactSize - extra,h));
      const beside = Math.min(scaleAlong(width - 2 * compactSize,w),scaleAlong(height - extra,h));
      const multiple = Math.max(0,above,beside);
      const side = multiple > 0 && multiple > above;
      const space = side ? (width - multiple * w) / 2 : height - extra - multiple * h;
      return {multiple,side,compact:multiple > 0 && space < buttonSize};
    }

    const game = capacity(nativeWidth,nativeHeight);
    let best = game;
    let layout = layouts[0];
    let canRotate = false;
    if (!hidden()) {
      // Prefer the normal orientation on ties. Honour manual rotation
      // while the requested case still fits.
      const choices = layouts.map(option => {
        if (option) frame.parentElement.dataset.layout = option;
        const size = dimensions(frame);
        return {...capacity(size.width,size.height,size.extra), layout:option};
      });
      const available = choices.filter(choice => choice.multiple > 0);
      canRotate = available.length > 1;
      best = available.find(choice => choice.layout === preferred)
        || choices.reduce((a,b) => a.multiple >= b.multiple ? a : b);
      layout = best.layout;
    }
    if (layout) frame.parentElement.dataset.layout = layout;
    const fits = best.multiple > 0;
    const factor = fits ? best.multiple : 1;
    if (!fits) {
      warning.textContent = game.multiple
        ? 'The device won’t fit at 1×. Open Display to hide the device or turn off integer scaling.'
        : 'Not enough room for 1×. The game needs ' + nativeWidth + ' × ' + nativeHeight +
          ' pixels plus room for the toolbar. Turn off integer scaling in Display or enlarge the window.';
    }
    warning.hidden = fits;
    player.classList.toggle('too-small',!fits);
    player.classList.toggle('side-tools',best.side);
    player.classList.toggle('compact-tools',best.compact);
    player.style.setProperty('--scaled-width',factor * nativeWidth + 'px');
    player.style.setProperty('--scaled-height',factor * nativeHeight + 'px');
    return {width:factor * nativeWidth, height:factor * nativeHeight, fits, layout, canRotate};
  }
  return {fit,hidden,setHidden};
}
