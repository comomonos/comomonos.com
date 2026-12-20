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

// Keep choices between cartridges even when the browser denies storage.
const temporary = new Map();
export function readPreference(key) {
  if (temporary.has(key)) return temporary.get(key);
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

export function writePreference(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key,JSON.stringify(value));
    temporary.delete(key);
  } catch { temporary.set(key,value); }
}

export function preferenceSwitch(button, key, initial, change, signal) {
  const saved = readPreference(key);
  let enabled = typeof saved === 'boolean' ? saved : initial;
  button.setAttribute('aria-checked',enabled);
  button.addEventListener('click',() => {
    enabled = !enabled;
    button.setAttribute('aria-checked',enabled);
    writePreference(key,enabled);
    change(enabled);
  },{signal});
  return () => enabled;
}
