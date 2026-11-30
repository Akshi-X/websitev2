/* Organizer-role filter applies to both timeline and gallery. Topic filter applies to gallery only. */
(() => {
  'use strict';
  const timeline = [...document.querySelectorAll('.timeline-entry[data-event-scope]')];
  const gallery = [...document.querySelectorAll('.gallery-event-card[data-event-scope]')];
  const scopeButtons = [...document.querySelectorAll('[data-scope-filter]')];
  const categoryButtons = [...document.querySelectorAll('.acm-category-tabs [data-category]')];
  let scope = 'all', category = 'all';
  const matchesScope = card => scope === 'all' || card.dataset.eventScope === scope;
  function update() {
    let timelineCount = 0, galleryCount = 0;
    for (const card of timeline) {
      const show = matchesScope(card); card.hidden = !show;
      if (show) { card.classList.toggle('left', timelineCount % 2 === 0); card.classList.toggle('right', timelineCount % 2 !== 0); timelineCount++; }
    }
    for (const card of gallery) {
      const show = matchesScope(card) && (category === 'all' || (card.dataset.category || '').split(/\s+/).includes(category));
      card.hidden = !show; if (show) galleryCount++;
    }
    scopeButtons.forEach(b => {const active = b.dataset.scopeFilter === scope; b.setAttribute('aria-pressed', String(active)); b.classList.toggle('active', active);});
    categoryButtons.forEach(b => {const active = b.dataset.category === category; b.setAttribute('aria-pressed', String(active)); b.classList.toggle('active', active);});
    document.querySelectorAll('[data-scope-status]').forEach(el => el.textContent = timelineCount ? `${timelineCount} timeline event${timelineCount === 1 ? '' : 's'}` : 'No events match this organizer role.');
    document.querySelectorAll('[data-gallery-status]').forEach(el => el.textContent = galleryCount ? `${galleryCount} featured event${galleryCount === 1 ? '' : 's'}` : 'No featured events match these filters.');
  }
  scopeButtons.forEach(b => b.addEventListener('click', () => {scope = b.dataset.scopeFilter; update();}));
  categoryButtons.forEach(b => b.addEventListener('click', () => {category = b.dataset.category; update();}));
  update();
})();
