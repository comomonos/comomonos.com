// A plain python -m http.server has directory listings instead of Jekyll.
// This module is excluded from Pages, where _includes/cards.html renders the links.
export async function previewGames() {
  const response = await fetch('/games/');
  if (!response.ok) throw new Error('Cannot list games');
  const list = new DOMParser().parseFromString(await response.text(),'text/html');
  const slugs = [...list.links].map(a => a.getAttribute('href'))
    .filter(path => /^[a-z0-9-]+\/$/.test(path)).map(path => path.slice(0,-1)).sort();
  const entries = await Promise.all(slugs.map(async slug => {
    try {
      const file = await fetch('/games/' + slug + '/metadata.json');
      if (!file.ok) throw new Error('Missing metadata.json');
      return {slug,game:await file.json()};
    } catch (error) {
      console.error(slug,error);
    }
  }));
  for (const {slug,game} of entries.filter(Boolean).sort((a,b) => (a.game.order ?? 1000) - (b.game.order ?? 1000))) {
    const gallery = document.getElementById(game.section)?.querySelector('.games');
    if (!gallery) continue;
    const base = '/games/' + slug + '/';
    const card = document.createElement('a');
    card.className = 'game';
    card.dataset.slug = slug;
    card.dataset.game = JSON.stringify(game);
    card.href = game.url || game.itch || base + game.rom;
    card.setAttribute('aria-label','Play ' + game.title + (game.warning ? ' (' + game.warning + ')' : '') +
      (card.href === game.itch ? ' on itch.io' : ''));
    card.innerHTML = '<div class="machine"><svg aria-hidden="true"><use/></svg><div class="cover"><img alt=""></div></div>';
    const machine = card.firstElementChild;
    machine.classList.add(game.device);
    if (game.motion) machine.classList.add(game.motion);
    if (game.color) machine.style.color = game.color;
    machine.querySelector('use').setAttribute('href','/assets/machines.svg#' + game.device);
    const cover = machine.querySelector('.cover');
    cover.firstElementChild.src = base + (game.cover || 'cover.png');
    if (game.tint) {
      cover.classList.add('tinted');
      cover.style.backgroundColor = game.tint;
    }
    if (game.coverTitle) {
      cover.classList.add('titled');
      const title = document.createElement('span');
      title.setAttribute('aria-hidden','true');
      title.textContent = game.coverTitle;
      if (game.badge) {
        const badge = document.createElement('small');
        badge.textContent = game.badge;
        title.append(' ',badge);
      }
      cover.append(title);
    }
    gallery.append(card);
  }
  if (['#games','#experiments'].includes(location.hash)) document.querySelector(location.hash).scrollIntoView();
}
