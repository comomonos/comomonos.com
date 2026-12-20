// Let each dialog's close handler restore focus and playback as usual.
export function dismissOutside(dialog, signal) {
  if ('closedBy' in dialog) {
    dialog.closedBy = 'any';
    return;
  }
  // Older browsers target the dialog for both its padding and its backdrop.
  // A drag that starts inside (for example on a slider) must stay inside.
  function backdrop(event) {
    if (event.target !== dialog) return false;
    const r = dialog.getBoundingClientRect();
    return event.clientX < r.left || event.clientX >= r.right ||
      event.clientY < r.top || event.clientY >= r.bottom;
  }
  let outside = false;
  dialog.addEventListener('pointerdown',event => { outside = backdrop(event); },{signal});
  dialog.addEventListener('click',event => {
    if (outside && backdrop(event)) dialog.close();
    outside = false;
  },{signal});
}

export function preferenceSwitch(button, key, initial, change, signal) {
  let enabled = initial;
  try {
    const saved = localStorage.getItem(key);
    if (saved !== null) enabled = saved === 'true';
  } catch { /* Private browsing. */ }
  button.setAttribute('aria-checked',enabled);
  button.addEventListener('click',() => {
    enabled = !enabled;
    button.setAttribute('aria-checked',enabled);
    try { localStorage.setItem(key,String(enabled)); } catch { /* Private browsing. */ }
    change(enabled);
  },{signal});
  return () => enabled;
}
